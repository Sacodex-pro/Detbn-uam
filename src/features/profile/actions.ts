
"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { profileSchema } from "@/features/profile/schemas";
import type { ActionState } from "@/features/auth/types";

const BUCKET = "member-avatars";
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const ALLOWED_MEMBERSHIP_KINDS = [
  "nouveau_bachelier",
  "membre",
  "ancien",
] as const;

type MembershipKind =
  (typeof ALLOWED_MEMBERSHIP_KINDS)[number];

function getExtension(file: File): string | null {
  switch (file.type) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    default:
      return null;
  }
}

export async function updateProfileAction(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const raw = {
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    phone: formData.get("phone"),
  };

  const parsed = profileSchema.safeParse(raw);

  if (!parsed.success) {
    return {
      status: "error",
      message: "Veuillez corriger les champs indiqués.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const membershipValue = formData.get("membershipKind");

  if (
    typeof membershipValue !== "string" ||
    !ALLOWED_MEMBERSHIP_KINDS.includes(
      membershipValue as MembershipKind
    )
  ) {
    return {
      status: "error",
      message: "Le statut sélectionné est invalide.",
    };
  }

  const membershipKind =
    membershipValue as MembershipKind;

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    console.error("PROFILE AUTH ERROR:", authError);

    return {
      status: "error",
      message: "Votre session a expiré. Veuillez vous reconnecter.",
    };
  }

  const {
    firstName,
    lastName,
    phone,
  } = parsed.data;

  const cleanPhone = phone?.trim() ? phone.trim() : null;

  const avatarValue = formData.get("avatar");

  const avatarFile =
    avatarValue instanceof File && avatarValue.size > 0
      ? avatarValue
      : null;

  const removeAvatar =
    formData.get("removeAvatar") === "true";

  let avatarUrl: string | null | undefined = undefined;

  // SUPPRESSION DE LA PHOTO

  if (removeAvatar) {
    const { data: files, error: listError } =
      await supabase.storage
        .from(BUCKET)
        .list(user.id);

    if (listError) {
      console.error("AVATAR LIST ERROR:", listError);

      return {
        status: "error",
        message: `Impossible de retrouver votre photo : ${listError.message}`,
      };
    }

    if (files && files.length > 0) {
      const paths = files.map(
        (file) => `${user.id}/${file.name}`
      );

      const { error: removeError } =
        await supabase.storage
          .from(BUCKET)
          .remove(paths);

      if (removeError) {
        console.error("AVATAR DELETE ERROR:", removeError);

        return {
          status: "error",
          message: `Impossible de supprimer votre photo : ${removeError.message}`,
        };
      }
    }

    avatarUrl = null;
  }

  // VALIDATION ET ENVOI DE LA PHOTO

  if (avatarFile) {
    if (!ALLOWED_TYPES.includes(avatarFile.type)) {
      return {
        status: "error",
        message: "Format invalide. Utilisez une image JPG, PNG ou WEBP.",
      };
    }

    if (avatarFile.size > MAX_FILE_SIZE) {
      return {
        status: "error",
        message: "Votre photo dépasse la limite autorisée de 5 Mo.",
      };
    }

    const extension = getExtension(avatarFile);

    if (!extension) {
      return {
        status: "error",
        message: "Impossible de déterminer le format de votre photo.",
      };
    }

    const filePath = `${user.id}/avatar.${extension}`;

    const { error: uploadError } =
      await supabase.storage
        .from(BUCKET)
        .upload(filePath, avatarFile, {
          cacheControl: "3600",
          upsert: true,
          contentType: avatarFile.type,
        });

    if (uploadError) {
      console.error("AVATAR STORAGE ERROR:", uploadError);

      return {
        status: "error",
        message: `Erreur Storage : ${uploadError.message}`,
      };
    }

    const {
      data: { publicUrl },
    } = supabase.storage
      .from(BUCKET)
      .getPublicUrl(filePath);

    avatarUrl = `${publicUrl}?t=${Date.now()}`;

    // SUPPRESSION DES ANCIENNES VERSIONS

    const { data: existingFiles, error: listError } =
      await supabase.storage
        .from(BUCKET)
        .list(user.id);

    if (!listError && existingFiles) {
      const oldFiles = existingFiles
        .filter(
          (file) =>
            file.name.startsWith("avatar.") &&
            file.name !== `avatar.${extension}`
        )
        .map((file) => `${user.id}/${file.name}`);

      if (oldFiles.length > 0) {
        const { error: cleanupError } =
          await supabase.storage
            .from(BUCKET)
            .remove(oldFiles);

        if (cleanupError) {
          console.error("AVATAR CLEANUP ERROR:", cleanupError);
        }
      }
    }
  }

  // ENREGISTREMENT DU PROFIL ET DU STATUT

  const profileData: {
    id: string;
    first_name: string;
    last_name: string;
    phone: string | null;
    membership_kind: MembershipKind;
    updated_at: string;
    avatar_url?: string | null;
  } = {
    id: user.id,
    first_name: firstName,
    last_name: lastName,
    phone: cleanPhone,
    membership_kind: membershipKind,
    updated_at: new Date().toISOString(),
  };

  if (avatarUrl !== undefined) {
    profileData.avatar_url = avatarUrl;
  }

  const { error: profileError } = await supabase
    .from("profiles")
    .upsert(profileData);

  if (profileError) {
    console.error("PROFILE UPDATE ERROR:", profileError);

    return {
      status: "error",
      message: `Impossible d'enregistrer votre profil : ${profileError.message}`,
    };
  }

  // MISE À JOUR DES MÉTADONNÉES UTILISATEUR

  const { error: metadataError } =
    await supabase.auth.updateUser({
      data: {
        first_name: firstName,
        last_name: lastName,
        phone: cleanPhone,
      },
    });

  if (metadataError) {
    console.error("USER METADATA ERROR:", metadataError);
  }

  // ACTUALISATION DES PAGES

  revalidatePath("/profil");
  revalidatePath("/tableau-de-bord");
  revalidatePath("/membres");

  return {
    status: "success",
    message: "Votre profil et votre statut DETBN ont été mis à jour.",
  };
}
