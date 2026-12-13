"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export type ZikrActionState = {
    error?: string;
    success?: string;
};

const BUCKET = "zikr";
const MAX_AUDIO_SIZE = 100 * 1024 * 1024;
const MAX_PHOTO_SIZE = 10 * 1024 * 1024;

const AUDIO_TYPES: Record<string, string> = {
    mp3: "audio/mpeg",
    m4a: "audio/mp4",
    mp4: "audio/mp4",
    wav: "audio/wav",
    ogg: "audio/ogg",
    webm: "audio/webm",
    aac: "audio/aac",
    flac: "audio/flac",
    wma: "audio/x-ms-wma",
    "3gp": "audio/3gpp",
};

const IMAGE_TYPES: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
    avif: "image/avif",
};

function extensionOf(name: string) {
    return name.split(".").pop()?.toLowerCase() ?? "";
}

function slugify(value: string) {
    return value
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

async function getAuthorization(userId: string) {
    const supabase = await createClient();

    const [{ data: member }, { data: role }] = await Promise.all([
        supabase
            .from("member_directory")
            .select("membership_kind")
            .eq("id", userId)
            .maybeSingle(),

        supabase
            .from("user_roles")
            .select("role")
            .eq("user_id", userId)
            .eq("role", "admin")
            .maybeSingle(),
    ]);

    const isAdmin = role?.role === "admin";

    const canPublish =
        member?.membership_kind === "membre" ||
        member?.membership_kind === "ancien" ||
        isAdmin;

    return { isAdmin, canPublish };
}

async function removeFiles(paths: string[]) {
    if (!paths.length) return;

    const supabase = await createClient();

    const { error } = await supabase.storage
        .from(BUCKET)
        .remove(paths);

    if (error) {
        console.error("Nettoyage Storage Zikr :", error);
    }
}

export async function createZikrAction(
    _previousState: ZikrActionState,
    formData: FormData
): Promise<ZikrActionState> {
    const supabase = await createClient();

    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        return { error: "Votre session a expiré. Reconnectez-vous." };
    }

    const { canPublish } = await getAuthorization(user.id);

    if (!canPublish) {
        return {
            error: "Vous n'êtes pas autorisé à publier un Zikr.",
        };
    }

    const name = String(formData.get("name") ?? "").trim();
    const audio = formData.get("audio");
    const photo = formData.get("photo");

    if (!name) {
        return { error: "Le nom du récitant est obligatoire." };
    }

    if (name.length > 120) {
        return { error: "Le nom ne doit pas dépasser 120 caractères." };
    }

    if (!(audio instanceof File) || audio.size === 0) {
        return { error: "Veuillez sélectionner un fichier audio." };
    }

    if (audio.size > MAX_AUDIO_SIZE) {
        return { error: "L'audio ne doit pas dépasser 100 Mo." };
    }

    const audioExtension = extensionOf(audio.name);
    const audioType = AUDIO_TYPES[audioExtension];

    if (!audioType) {
        return {
            error: "Format audio non accepté.",
        };
    }

    let photoFile: File | null = null;
    let photoType: string | null = null;

    if (photo instanceof File && photo.size > 0) {
        if (photo.size > MAX_PHOTO_SIZE) {
            return {
                error: "La photo ne doit pas dépasser 10 Mo.",
            };
        }

        const photoExtension = extensionOf(photo.name);
        photoType = IMAGE_TYPES[photoExtension];

        if (!photoType) {
            return {
                error: "Format photo non accepté.",
            };
        }

        photoFile = photo;
    }

    const slug =
        `zikr-${slugify(name)}-${crypto.randomUUID().slice(0, 8)}`;

    const { data: zikr, error: insertError } = await supabase
        .from("zikr")
        .insert({
            author_id: user.id,
            name,
            slug,
            is_published: true,
        })
        .select("id")
        .single();

    if (insertError || !zikr) {
        console.error("Création Zikr :", insertError);

        return { error: "Impossible de créer le Zikr." };
    }

    const uploadedPaths: string[] = [];

    try {
        const audioPath =
            `${user.id}/${zikr.id}/${crypto.randomUUID()}.${audioExtension}`;

        const normalizedAudio = new File(
            [audio],
            audio.name,
            { type: audioType }
        );

        const { error: audioError } = await supabase.storage
            .from(BUCKET)
            .upload(audioPath, normalizedAudio, {
                contentType: audioType,
                upsert: false,
                cacheControl: "3600",
            });

        if (audioError) throw audioError;

        uploadedPaths.push(audioPath);

        const audioUrl = supabase.storage
            .from(BUCKET)
            .getPublicUrl(audioPath).data.publicUrl;

        const mediaRecords = [
            {
                zikr_id: zikr.id,
                media_type: "audio",
                file_name: audio.name,
                file_url: audioUrl,
                file_path: audioPath,
                file_size: audio.size,
            },
        ];

        if (photoFile && photoType) {
            const photoExtension = extensionOf(photoFile.name);

            const photoPath =
                `${user.id}/${zikr.id}/${crypto.randomUUID()}.${photoExtension}`;

            const normalizedPhoto = new File(
                [photoFile],
                photoFile.name,
                { type: photoType }
            );

            const { error: photoError } = await supabase.storage
                .from(BUCKET)
                .upload(photoPath, normalizedPhoto, {
                    contentType: photoType,
                    upsert: false,
                    cacheControl: "3600",
                });

            if (photoError) throw photoError;

            uploadedPaths.push(photoPath);

            const photoUrl = supabase.storage
                .from(BUCKET)
                .getPublicUrl(photoPath).data.publicUrl;

            mediaRecords.push({
                zikr_id: zikr.id,
                media_type: "image",
                file_name: photoFile.name,
                file_url: photoUrl,
                file_path: photoPath,
                file_size: photoFile.size,
            });
        }

        const { error: mediaError } = await supabase
            .from("zikr_media")
            .insert(mediaRecords);

        if (mediaError) throw mediaError;

    } catch (error) {
        console.error("Publication Zikr :", error);

        await removeFiles(uploadedPaths);

        await supabase
            .from("zikr")
            .delete()
            .eq("id", zikr.id);

        return {
            error: "La publication a échoué. Vérifiez vos fichiers et réessayez.",
        };
    }

    revalidatePath("/zikr");

    return {
        success: "Votre Zikr a été publié avec succès.",
    };
}

export async function deleteZikrAction(
    _previousState: ZikrActionState,
    formData: FormData
): Promise<ZikrActionState> {
    const supabase = await createClient();

    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        return { error: "Votre session a expiré." };
    }

    const zikrId = String(formData.get("zikrId") ?? "").trim();

    if (!zikrId) {
        return { error: "Identifiant du Zikr manquant." };
    }

    const { isAdmin } = await getAuthorization(user.id);

    const { data: zikr, error: zikrError } = await supabase
        .from("zikr")
        .select("id, author_id")
        .eq("id", zikrId)
        .maybeSingle();

    if (zikrError || !zikr) {
        return { error: "Ce Zikr est introuvable." };
    }

    if (!isAdmin && zikr.author_id !== user.id) {
        return {
            error: "Vous ne pouvez supprimer que vos propres publications.",
        };
    }

    const { data: media, error: mediaError } = await supabase
        .from("zikr_media")
        .select("file_path")
        .eq("zikr_id", zikrId);

    if (mediaError) {
        return {
            error: "Impossible de récupérer les fichiers associés.",
        };
    }

    const paths = (media ?? [])
        .map((item) => item.file_path)
        .filter((path): path is string => Boolean(path));

    const { error: deleteError } = await supabase
        .from("zikr")
        .delete()
        .eq("id", zikrId);

    if (deleteError) {
        console.error("Suppression Zikr :", deleteError);

        return {
            error: "Impossible de supprimer cette publication.",
        };
    }

    await removeFiles(paths);

    revalidatePath("/zikr");

    return {
        success: "Le Zikr a été supprimé.",
    };
}