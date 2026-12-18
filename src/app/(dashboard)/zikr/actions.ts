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

type ZikrFileInput = {
    name: string;
    size: number;
    type: string;
    path?: string;
};

type PrepareZikrInput = {
    name: string;
    audio: ZikrFileInput;
    photo: ZikrFileInput | null;
};

type FinalizeZikrInput = {
    zikrId: string;
    audio: ZikrFileInput & { path: string };
    photo: (ZikrFileInput & { path: string }) | null;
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

function isValidFileName(name: string) {
    return (
        typeof name === "string" &&
        name.length > 0 &&
        name.length <= 255 &&
        !name.includes("/") &&
        !name.includes("\\")
    );
}

function validateAudio(file: ZikrFileInput) {
    if (!file || !isValidFileName(file.name)) {
        return "Nom du fichier audio invalide.";
    }

    if (
        !Number.isSafeInteger(file.size) ||
        file.size <= 0 ||
        file.size > MAX_AUDIO_SIZE
    ) {
        return "L'audio ne doit pas dépasser 100 Mo.";
    }

    const extension = extensionOf(file.name);

    if (!AUDIO_TYPES[extension]) {
        return "Format audio non accepté.";
    }

    return null;
}

function validatePhoto(file: ZikrFileInput) {
    if (!file || !isValidFileName(file.name)) {
        return "Nom du fichier photo invalide.";
    }

    if (
        !Number.isSafeInteger(file.size) ||
        file.size <= 0 ||
        file.size > MAX_PHOTO_SIZE
    ) {
        return "La photo ne doit pas dépasser 10 Mo.";
    }

    const extension = extensionOf(file.name);

    if (!IMAGE_TYPES[extension]) {
        return "Format photo non accepté.";
    }

    return null;
}

async function getCurrentUser() {
    const supabase = await createClient();

    const {
        data: { user },
        error,
    } = await supabase.auth.getUser();

    if (error || !user) {
        return {
            supabase,
            user: null,
        };
    }

    return {
        supabase,
        user,
    };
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

    return {
        isAdmin,
        canPublish,
    };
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

/**
 * Vérifie qu'un fichier transféré existe réellement
 * dans le dossier de la publication et que sa taille correspond.
 */
async function verifyUploadedFile(
    userId: string,
    zikrId: string,
    file: ZikrFileInput & { path: string }
): Promise<boolean> {
    const expectedPrefix = `${userId}/${zikrId}/`;

    if (!file.path.startsWith(expectedPrefix)) {
        console.error("Vérification Zikr : chemin hors du dossier attendu", {
            expectedPrefix,
            receivedPath: file.path,
        });
        return false;
    }

    const fileName = file.path.slice(expectedPrefix.length);

    if (
        !fileName ||
        fileName.includes("/") ||
        fileName.includes("\\") ||
        !isValidFileName(file.name)
    ) {
        console.error("Vérification Zikr : nom de fichier ou chemin invalide", {
            fileName,
            originalName: file.name,
        });
        return false;
    }

    const supabase = await createClient();
    const publicUrl = supabase.storage
        .from(BUCKET)
        .getPublicUrl(file.path).data.publicUrl;

    // Un bucket public permet de vérifier l'objet sans demander une permission
    // de LIST sur storage.objects. La liste était la cause possible du faux échec.
    try {
        const response = await fetch(publicUrl, {
            method: "HEAD",
            cache: "no-store",
        });

        if (!response.ok) {
            console.error("Vérification Storage Zikr : objet inaccessible", {
                status: response.status,
                statusText: response.statusText,
                path: file.path,
            });
            return false;
        }

        const contentLength = response.headers.get("content-length");

        if (contentLength !== null) {
            const uploadedSize = Number(contentLength);
            if (Number.isFinite(uploadedSize) && uploadedSize !== file.size) {
                console.error("Vérification Storage Zikr : taille différente", {
                    expectedSize: file.size,
                    uploadedSize,
                    path: file.path,
                });
                return false;
            }
        }

        // Si le serveur/CDN ne renvoie pas Content-Length, demander les métadonnées.
        if (contentLength === null) {
            const { data, error } = await supabase.storage
                .from(BUCKET)
                .info(file.path);

            if (error || !data) {
                console.error("Vérification métadonnées Storage Zikr :", {
                    error,
                    path: file.path,
                });
                // L'objet a répondu 2xx au HEAD : sa présence est confirmée.
                return true;
            }

            if (Number(data.size) !== file.size) {
                console.error("Vérification Storage Zikr : taille différente", {
                    expectedSize: file.size,
                    uploadedSize: data.size,
                    path: file.path,
                });
                return false;
            }
        }

        return true;
    } catch (error) {
        console.error("Vérification Storage Zikr : erreur réseau", {
            error,
            path: file.path,
        });
        return false;
    }
}

/**
 * ÉTAPE 1
 * Création d'une publication temporaire.
 * Aucun fichier n'est envoyé au serveur Next.js.
 */
export async function prepareZikrAction(
    input: PrepareZikrInput
): Promise<
    | {
        success: true;
        zikrId: string;
        audioPath: string;
        photoPath: string | null;
    }
    | {
        success: false;
        error: string;
    }
> {
    try {
        const { supabase, user } = await getCurrentUser();

        if (!user) {
            return {
                success: false,
                error: "Votre session a expiré. Reconnectez-vous.",
            };
        }

        const { canPublish } = await getAuthorization(user.id);

        if (!canPublish) {
            return {
                success: false,
                error: "Vous n'êtes pas autorisé à publier un Zikr.",
            };
        }

        const name = String(input?.name ?? "").trim();

        if (!name) {
            return {
                success: false,
                error: "Le nom du récitant est obligatoire.",
            };
        }

        if (name.length > 120) {
            return {
                success: false,
                error: "Le nom ne doit pas dépasser 120 caractères.",
            };
        }

        const audioError = validateAudio(input.audio);

        if (audioError) {
            return {
                success: false,
                error: audioError,
            };
        }

        if (input.photo) {
            const photoError = validatePhoto(input.photo);

            if (photoError) {
                return {
                    success: false,
                    error: photoError,
                };
            }
        }

        const slug =
            `zikr-${slugify(name)}-${crypto.randomUUID().slice(0, 8)}`;

        // Création d'un Zikr temporairement non publié.
        const { data: zikr, error: insertError } = await supabase
            .from("zikr")
            .insert({
                author_id: user.id,
                name,
                slug,
                is_published: false,
            })
            .select("id")
            .single();

        if (insertError || !zikr) {
            console.error("Préparation Zikr :", insertError);

            return {
                success: false,
                error: "Impossible de préparer la publication.",
            };
        }

        const audioExtension = extensionOf(input.audio.name);

        const audioPath =
            `${user.id}/${zikr.id}/${crypto.randomUUID()}.${audioExtension}`;

        let photoPath: string | null = null;

        if (input.photo) {
            const photoExtension = extensionOf(input.photo.name);

            photoPath =
                `${user.id}/${zikr.id}/${crypto.randomUUID()}.${photoExtension}`;
        }

        return {
            success: true,
            zikrId: zikr.id,
            audioPath,
            photoPath,
        };

    } catch (error) {
        console.error("prepareZikrAction :", error);

        return {
            success: false,
            error: "Une erreur est survenue pendant la préparation.",
        };
    }
}

/**
 * ÉTAPE 2
 * Vérification des fichiers envoyés directement à Supabase Storage.
 * Enregistrement des médias et publication du Zikr.
 */
export async function finalizeZikrAction(
    input: FinalizeZikrInput
): Promise<{
    success: boolean;
    error?: string;
    message?: string;
}> {
    try {
        const { supabase, user } = await getCurrentUser();

        if (!user) {
            return {
                success: false,
                error: "Votre session a expiré. Reconnectez-vous.",
            };
        }

        const { canPublish } = await getAuthorization(user.id);

        if (!canPublish) {
            return {
                success: false,
                error: "Vous n'êtes pas autorisé à publier un Zikr.",
            };
        }

        const zikrId = String(input?.zikrId ?? "").trim();

        if (!zikrId) {
            return {
                success: false,
                error: "Identifiant du Zikr manquant.",
            };
        }

        const audioError = validateAudio(input.audio);

        if (audioError) {
            return {
                success: false,
                error: audioError,
            };
        }

        if (input.photo) {
            const photoError = validatePhoto(input.photo);

            if (photoError) {
                return {
                    success: false,
                    error: photoError,
                };
            }
        }

        // Vérifier que la publication appartient à l'utilisateur.
        const { data: zikr, error: zikrError } = await supabase
            .from("zikr")
            .select("id, author_id, is_published")
            .eq("id", zikrId)
            .eq("author_id", user.id)
            .maybeSingle();

        if (zikrError || !zikr) {
            return {
                success: false,
                error: "Cette publication est introuvable.",
            };
        }

        if (zikr.is_published) {
            return {
                success: false,
                error: "Cette publication a déjà été finalisée.",
            };
        }

        // Vérification réelle du transfert audio.
        const audioExists = await verifyUploadedFile(
            user.id,
            zikrId,
            input.audio
        );

        if (!audioExists) {
            return {
                success: false,
                error: "Le fichier audio n'a pas été correctement transféré.",
            };
        }

        // Vérification réelle de la photo.
        if (input.photo) {
            const photoExists = await verifyUploadedFile(
                user.id,
                zikrId,
                input.photo
            );

            if (!photoExists) {
                return {
                    success: false,
                    error: "La photo n'a pas été correctement transférée.",
                };
            }
        }

        const audioUrl = supabase.storage
            .from(BUCKET)
            .getPublicUrl(input.audio.path)
            .data.publicUrl;

        const mediaRecords = [
            {
                zikr_id: zikrId,
                media_type: "audio",
                file_name: input.audio.name,
                file_url: audioUrl,
                file_path: input.audio.path,
                file_size: input.audio.size,
            },
        ];

        if (input.photo) {
            const photoUrl = supabase.storage
                .from(BUCKET)
                .getPublicUrl(input.photo.path)
                .data.publicUrl;

            mediaRecords.push({
                zikr_id: zikrId,
                media_type: "image",
                file_name: input.photo.name,
                file_url: photoUrl,
                file_path: input.photo.path,
                file_size: input.photo.size,
            });
        }

        // Enregistrement des médias.
        const { error: mediaError } = await supabase
            .from("zikr_media")
            .insert(mediaRecords);

        if (mediaError) {
            console.error("Enregistrement médias Zikr :", mediaError);

            return {
                success: false,
                error: "Impossible d'enregistrer les fichiers associés.",
            };
        }

        // Publication définitive.
        const { data: publishedZikr, error: publishError } = await supabase
            .from("zikr")
            .update({
                is_published: true,
            })
            .eq("id", zikrId)
            .eq("author_id", user.id)
            .eq("is_published", false)
            .select("id")
            .maybeSingle();

        if (publishError || !publishedZikr) {
            console.error("Finalisation Zikr :", publishError);

            // Annuler les médias si la publication échoue.
            await supabase
                .from("zikr_media")
                .delete()
                .eq("zikr_id", zikrId);

            return {
                success: false,
                error: "Impossible de finaliser la publication. Vérifiez les autorisations Supabase.",
            };
        }

        revalidatePath("/zikr");

        return {
            success: true,
            message: "Votre Zikr a été publié avec succès.",
        };

    } catch (error) {
        console.error("finalizeZikrAction :", error);

        return {
            success: false,
            error: "Une erreur est survenue pendant la finalisation.",
        };
    }
}

/**
 * ANNULATION
 * Supprime une publication temporaire appartenant à l'utilisateur.
 */
export async function cancelZikrAction(
    zikrId: string
): Promise<{
    success: boolean;
    error?: string;
}> {
    try {
        const { supabase, user } = await getCurrentUser();

        if (!user) {
            return {
                success: false,
                error: "Votre session a expiré.",
            };
        }

        if (!zikrId) {
            return {
                success: false,
                error: "Identifiant du Zikr manquant.",
            };
        }

        const { data: zikr, error: zikrError } = await supabase
            .from("zikr")
            .select("id, author_id, is_published")
            .eq("id", zikrId)
            .eq("author_id", user.id)
            .maybeSingle();

        if (zikrError || !zikr) {
            return {
                success: false,
                error: "Publication temporaire introuvable.",
            };
        }

        if (zikr.is_published) {
            return {
                success: false,
                error: "Cette publication est déjà publiée.",
            };
        }

        // Récupérer les fichiers présents dans le dossier temporaire.
        const { data: files, error: listError } = await supabase.storage
            .from(BUCKET)
            .list(`${user.id}/${zikrId}`, {
                limit: 100,
            });

        if (listError) {
            console.error("Liste des fichiers temporaires :", listError);
        }

        const paths = (files ?? []).map(
            (file) => `${user.id}/${zikrId}/${file.name}`
        );

        // Supprimer la publication temporaire.
        const { error: deleteError } = await supabase
            .from("zikr")
            .delete()
            .eq("id", zikrId)
            .eq("author_id", user.id)
            .eq("is_published", false);

        if (deleteError) {
            console.error("Annulation Zikr :", deleteError);

            return {
                success: false,
                error: "Impossible d'annuler cette publication.",
            };
        }

        await removeFiles(paths);

        revalidatePath("/zikr");

        return {
            success: true,
        };

    } catch (error) {
        console.error("cancelZikrAction :", error);

        return {
            success: false,
            error: "Une erreur est survenue pendant l'annulation.",
        };
    }
}

/**
 * SUPPRESSION D'UN ZIKR PUBLIÉ
 * Réservée à son auteur ou à un administrateur.
 */
export async function deleteZikrAction(
    _previousState: ZikrActionState,
    formData: FormData
): Promise<ZikrActionState> {
    const supabase = await createClient();

    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        return {
            error: "Votre session a expiré.",
        };
    }

    const zikrId = String(formData.get("zikrId") ?? "").trim();

    if (!zikrId) {
        return {
            error: "Identifiant du Zikr manquant.",
        };
    }

    const { isAdmin } = await getAuthorization(user.id);

    const { data: zikr, error: zikrError } = await supabase
        .from("zikr")
        .select("id, author_id")
        .eq("id", zikrId)
        .maybeSingle();

    if (zikrError || !zikr) {
        return {
            error: "Ce Zikr est introuvable.",
        };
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