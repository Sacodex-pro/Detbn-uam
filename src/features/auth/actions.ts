"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/features/auth/types";

import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/features/auth/schemas";

const AVATAR_BUCKET = "member-avatars";
const MAX_AVATAR_SIZE = 5 * 1024 * 1024;

const ALLOWED_AVATAR_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

function getAvatarExtension(file: File): string | null {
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

function getOriginFromHeaders(headerList: Headers) {
  const origin = headerList.get("origin");

  if (origin) return origin;

  const host =
    headerList.get("x-forwarded-host") ??
    headerList.get("host");

  const proto =
    headerList.get("x-forwarded-proto") ?? "http";

  if (host) return `${proto}://${host}`;

  return (
    process.env.NEXT_PUBLIC_SITE_URL ??
    "http://localhost:3000"
  );
}

function fieldErrors(error: {
  flatten: () => { fieldErrors: Record<string, string[]> };
}) {
  return error.flatten().fieldErrors;
}

// ==========================================
// INSCRIPTION
// ==========================================

export async function registerAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const isBureauMember = String(
    formData.get("isBureauMember") ?? "false",
  );

  const raw = {
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    email: formData.get("email"),
    phone: formData.get("phone"),

    membershipKind: formData.get("membershipKind"),

    institution: formData.get("institution"),
    originCity: formData.get("originCity"),

    isBureauMember,

    bureauPost: String(
      formData.get("bureauPost") ?? "",
    ),

    bureauPostLabel: String(
      formData.get("bureauPostLabel") ?? "",
    ),

    bureauMandateStatus: String(
      formData.get("bureauMandateStatus") ?? "",
    ),

    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  };

  const parsed = registerSchema.safeParse(raw);

  if (!parsed.success) {
    console.error(
      "[ERREURS VALIDATION INSCRIPTION]",
      parsed.error.flatten(),
    );

    return {
      status: "error",
      message: "Veuillez corriger les champs indiqués.",
      fieldErrors: fieldErrors(parsed.error),
    };
  }

  // Vérification de la photo avant de créer le compte.
  const avatarValue = formData.get("avatar");

  const avatarFile =
    avatarValue instanceof File && avatarValue.size > 0
      ? avatarValue
      : null;

  if (avatarFile) {
    if (!ALLOWED_AVATAR_TYPES.includes(avatarFile.type)) {
      return {
        status: "error",
        message: "Format de photo invalide. Utilisez JPG, PNG ou WEBP.",
      };
    }

    if (avatarFile.size > MAX_AVATAR_SIZE) {
      return {
        status: "error",
        message: "La photo ne doit pas dépasser 5 Mo.",
      };
    }
  }

  const {
    firstName,
    lastName,
    email,
    phone,
    membershipKind,
    institution,
    originCity,
    bureauPost,
    bureauPostLabel,
    bureauMandateStatus,
    password,
  } = parsed.data;

  try {
    const supabase = await createClient();

    // Création du compte.
    const { data, error } = await supabase.auth.signUp({
      email,
      password,

      options: {
        data: {
          first_name: firstName,
          last_name: lastName,
          phone,

          membership_kind: membershipKind,

          institution,
          origin_city: originCity,

          is_bureau_member: isBureauMember === "true",

          bureau_post:
            isBureauMember === "true"
              ? bureauPost
              : null,

          bureau_post_label:
            isBureauMember === "true" &&
              bureauPost === "autre"
              ? bureauPostLabel
              : null,

          bureau_mandate_status:
            isBureauMember === "true"
              ? bureauMandateStatus
              : null,
        },
      },
    });

    if (error) {
      console.error(
        "[ERREUR INSCRIPTION SUPABASE]",
        error,
      );

      console.error(
        "[CAUSE RESEAU]",
        (error as Error & { cause?: unknown }).cause,
      );

      const lowered = error.message.toLowerCase();

      const message =
        lowered.includes("already registered") ||
          lowered.includes("already exists")
          ? "Un compte existe déjà avec cette adresse e-mail."
          : "Impossible de créer le compte. Veuillez réessayer.";

      return {
        status: "error",
        message,
      };
    }

    // Détection d'un compte déjà existant.
    if (
      data.user &&
      Array.isArray(data.user.identities) &&
      data.user.identities.length === 0
    ) {
      return {
        status: "error",
        message:
          "Un compte existe déjà avec cette adresse e-mail.",
      };
    }

    // Vérification de la session.
    if (!data.user || !data.session) {
      console.error(
        "[INSCRIPTION SANS SESSION]",
        "Vérifiez que Confirm email est désactivé dans Supabase.",
      );

      return {
        status: "error",
        message:
          "Le compte a été créé, mais aucune session n'a été ouverte. Vérifiez que la confirmation par e-mail est désactivée dans Supabase, puis réessayez de vous connecter.",
      };
    }

    // ==========================================
    // ENREGISTREMENT DE LA PHOTO
    // ==========================================

    if (avatarFile) {
      const extension = getAvatarExtension(avatarFile);

      if (!extension) {
        return {
          status: "error",
          message:
            "Votre compte a été créé, mais le format de la photo est invalide.",
        };
      }

      const filePath = `${data.user.id}/avatar.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from(AVATAR_BUCKET)
        .upload(filePath, avatarFile, {
          cacheControl: "3600",
          upsert: true,
          contentType: avatarFile.type,
        });

      if (uploadError) {
        console.error(
          "[ERREUR ENVOI PHOTO INSCRIPTION]",
          {
            message: uploadError.message,
            userId: data.user.id,
            filePath,
          },
        );

        return {
          status: "error",
          message:
            "Votre compte a été créé et vous êtes connecté, mais l'envoi de la photo a échoué. Vous pourrez l'ajouter depuis votre profil.",
        };
      }

      const {
        data: { publicUrl },
      } = supabase.storage
        .from(AVATAR_BUCKET)
        .getPublicUrl(filePath);

      // Enregistrement de l'URL dans le profil.
      const { error: profileError } = await supabase
        .from("profiles")
        .upsert(
          {
            id: data.user.id,
            avatar_url: publicUrl,
            updated_at: new Date().toISOString(),
          },
          {
            onConflict: "id",
          },
        );

      if (profileError) {
        console.error(
          "[ERREUR ENREGISTREMENT PHOTO PROFIL]",
          profileError,
        );

        return {
          status: "error",
          message:
            "Votre compte a été créé, mais la photo n'a pas pu être associée à votre profil. Vous pourrez réessayer depuis votre espace personnel.",
        };
      }
    }

  } catch (error) {
    console.error(
      "[ERREUR INATTENDUE INSCRIPTION]",
      error,
    );

    return {
      status: "error",
      message:
        "Une erreur technique empêche la création du compte.",
    };
  }

  redirect("/tableau-de-bord");
}

// ==========================================
// CONNEXION
// ==========================================

export async function loginAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const raw = {
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next")?.toString() || undefined,
  };

  const parsed = loginSchema.safeParse(raw);

  if (!parsed.success) {
    return {
      status: "error",
      message: "Veuillez corriger les champs indiqués.",
      fieldErrors: fieldErrors(parsed.error),
    };
  }

  const { email, password, next } = parsed.data;

  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    const lowered = error.message.toLowerCase();

    const message = lowered.includes("email not confirmed")
      ? "Votre adresse e-mail n'est pas encore vérifiée."
      : lowered.includes("invalid login credentials")
        ? "Adresse e-mail ou mot de passe incorrect."
        : "Connexion impossible. Veuillez réessayer.";

    return {
      status: "error",
      message,
    };
  }

  const safeNext =
    next && next.startsWith("/")
      ? next
      : "/tableau-de-bord";

  redirect(safeNext);
}

// ==========================================
// MOT DE PASSE OUBLIÉ
// ==========================================

export async function forgotPasswordAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const raw = {
    email: formData.get("email"),
  };

  const parsed = forgotPasswordSchema.safeParse(raw);

  if (!parsed.success) {
    return {
      status: "error",
      message: "Veuillez indiquer une adresse e-mail valide.",
      fieldErrors: fieldErrors(parsed.error),
    };
  }

  const { email } = parsed.data;

  const supabase = await createClient();

  const origin = getOriginFromHeaders(await headers());

  const { error } = await supabase.auth.resetPasswordForEmail(
    email,
    {
      redirectTo: `${origin}/auth/callback?type=recovery&next=/reinitialiser-mot-de-passe`,
    },
  );

  if (error) {
    console.error(
      "[ERREUR RÉINITIALISATION MOT DE PASSE]",
      error,
    );
  }

  return {
    status: "success",
    message:
      "Si un compte correspond à cette adresse, un lien de réinitialisation a été envoyé.",
  };
}

// ==========================================
// RÉINITIALISATION DU MOT DE PASSE
// ==========================================

export async function resetPasswordAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const raw = {
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  };

  const parsed = resetPasswordSchema.safeParse(raw);

  if (!parsed.success) {
    return {
      status: "error",
      message: "Veuillez corriger les champs indiqués.",
      fieldErrors: fieldErrors(parsed.error),
    };
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      status: "error",
      message:
        "Le lien de réinitialisation est invalide ou a expiré. Veuillez refaire une demande.",
    };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return {
      status: "error",
      message:
        "Impossible de mettre à jour le mot de passe. Veuillez réessayer.",
    };
  }

  redirect("/connexion?reset=1");
}

// ==========================================
// DÉCONNEXION
// ==========================================

export async function signOutAction() {
  const supabase = await createClient();

  await supabase.auth.signOut();

  redirect("/connexion");
}

// ==========================================
// RENVOI DE CONFIRMATION
// ==========================================

export async function resendVerificationAction(
  formData: FormData,
): Promise<void> {
  const email = String(
    formData.get("email") ?? "",
  ).trim();

  if (!email) return;

  const supabase = await createClient();

  const origin = getOriginFromHeaders(await headers());

  await supabase.auth.resend({
    type: "signup",
    email,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=/tableau-de-bord`,
    },
  });
}
