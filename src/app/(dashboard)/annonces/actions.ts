"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { sendAnnouncementPush } from "@/lib/push/send-announcement-push";

const BUCKET_NAME = "annonces";
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const EXTENSIONS: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
};

type PublicationData = {
    title: string;
    description: string;
    goudiAlJumaa: boolean;
    imagePath: string | null;
    imageType: string | null;
    imageSize: number;
};

async function getSession() {
    const supabase = await createClient();

    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        return {
            supabase,
            user: null,
            profile: null,
            eligible: false,
        };
    }

    const { data: profile, error } = await supabase
        .from("member_directory")
        .select("id,first_name,last_name,membership_kind")
        .eq("id", user.id)
        .maybeSingle();

    if (error) {
        console.error("Erreur profil annonces :", error);
    }

    const eligible =
        profile?.membership_kind === "membre" ||
        profile?.membership_kind === "ancien" ||
        profile?.membership_kind === "nouveau_bachelier";

    return {
        supabase,
        user,
        profile,
        eligible,
    };
}

async function nettoyerImage(
    supabase: Awaited<ReturnType<typeof createClient>>,
    userId: string,
    imagePath: string | null
) {
    if (!imagePath || !imagePath.startsWith(`${userId}/`)) {
        return;
    }

    const { error } = await supabase.storage
        .from(BUCKET_NAME)
        .remove([imagePath]);

    if (error) {
        console.error("Erreur nettoyage image :", error);
    }
}

/* PUBLICATION */

export async function publierAnnonceAction(
    payload: PublicationData
): Promise<{ success: boolean; error?: string }> {
    const { supabase, user, profile, eligible } = await getSession();

    if (!user) {
        return { success: false, error: "session" };
    }

    if (!eligible) {
        return { success: false, error: "permission" };
    }

    const title = String(payload.title ?? "").trim();
    const description = String(payload.description ?? "").trim();
    const imagePath = payload.imagePath || null;

    if (title.length < 3 || title.length > 150) {
        await nettoyerImage(supabase, user.id, imagePath);
        return { success: false, error: "titre" };
    }

    if (description.length < 5 || description.length > 10000) {
        await nettoyerImage(supabase, user.id, imagePath);
        return { success: false, error: "description" };
    }

    if (imagePath) {
        const extension = EXTENSIONS[payload.imageType ?? ""];

        if (
            !extension ||
            !imagePath.startsWith(`${user.id}/`) ||
            payload.imageSize <= 0 ||
            payload.imageSize > MAX_IMAGE_SIZE
        ) {
            await nettoyerImage(supabase, user.id, imagePath);
            return { success: false, error: "image" };
        }

        const { data: storedFile, error: storageError } =
            await supabase.storage
                .from(BUCKET_NAME)
                .info(imagePath);

        if (storageError || !storedFile) {
            console.error("Image introuvable dans Supabase :", storageError);

            await nettoyerImage(supabase, user.id, imagePath);

            return { success: false, error: "image" };
        }
    }

    const { error: insertError } = await supabase
        .from("announcements")
        .insert({
            author_id: user.id,
            title,
            description,
            image_path: imagePath,
            goudi_al_jumaa: Boolean(payload.goudiAlJumaa),
        });

    if (insertError) {
        console.error("Erreur insertion annonce :", insertError);

        await nettoyerImage(supabase, user.id, imagePath);

        return { success: false, error: "publication" };
    }

    const authorName =
        [profile?.first_name, profile?.last_name]
            .filter(Boolean)
            .join(" ") || "Un membre de Daïra";

    try {
        await sendAnnouncementPush({
            authorId: user.id,
            authorName,
            title,
            description,
        });
    } catch (error) {
        console.error("Erreur notification Push :", error);
    }

    revalidatePath("/annonces");

    return { success: true };
}

/* SUPPRESSION EN UN CLIC */

export async function supprimerAnnonce(formData: FormData) {
    "use server";

    const { supabase, user, eligible } = await getSession();

    if (!user) {
        redirect("/connexion");
    }

    if (!eligible) {
        redirect("/annonces?erreur=permission");
    }

    const announcementId = String(
        formData.get("announcement_id") ?? ""
    );

    if (!announcementId) {
        redirect("/annonces?erreur=suppression");
    }

    const { data: annonce, error: fetchError } = await supabase
        .from("announcements")
        .select("id,author_id,image_path")
        .eq("id", announcementId)
        .eq("author_id", user.id)
        .maybeSingle();

    if (fetchError || !annonce) {
        console.error("Annonce introuvable ou non autorisée :", fetchError);

        redirect("/annonces?erreur=suppression");
    }

    const { error: deleteError } = await supabase
        .from("announcements")
        .delete()
        .eq("id", announcementId)
        .eq("author_id", user.id);

    if (deleteError) {
        console.error("Erreur suppression annonce :", deleteError);

        redirect("/annonces?erreur=suppression");
    }

    if (annonce.image_path) {
        const { error: imageError } = await supabase.storage
            .from(BUCKET_NAME)
            .remove([annonce.image_path]);

        if (imageError) {
            console.error("Erreur suppression photo :", imageError);
        }
    }

    revalidatePath("/annonces");

    redirect("/annonces");
}