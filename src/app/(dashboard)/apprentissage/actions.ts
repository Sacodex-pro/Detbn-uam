"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

const MAX_FILE_SIZE = 100 * 1024 * 1024;

const ALLOWED_EXTENSIONS = [
    "jpg", "jpeg", "png", "webp",
    "mp3", "aac", "m4a", "mp4", "wav", "wave",
    "ogg", "oga", "opus", "flac", "wma", "webm",
    "3gp", "3gpp", "amr", "awb", "3g2",
    "caf", "aif", "aiff",
    "pdf",
];

const MIME_TYPES: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",

    mp3: "audio/mpeg",
    aac: "audio/aac",
    m4a: "audio/mp4",
    mp4: "audio/mp4",
    wav: "audio/wav",
    wave: "audio/wav",
    ogg: "audio/ogg",
    oga: "audio/ogg",
    opus: "audio/ogg",
    flac: "audio/flac",
    wma: "audio/x-ms-wma",
    webm: "audio/webm",

    "3gp": "audio/3gpp",
    "3gpp": "audio/3gpp",
    amr: "audio/amr",
    awb: "audio/amr-wb",
    "3g2": "audio/3gpp2",

    caf: "audio/x-caf",
    aif: "audio/aiff",
    aiff: "audio/aiff",

    pdf: "application/pdf",
};

type MediaRecord = {
    dars_id: string;
    media_type: string;
    file_name: string;
    file_url: string;
    file_path: string;
    file_size: number;
};

export type DeleteDarsState = {
    error?: string;
    success?: string;
};

function slugify(value: string) {
    return value
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

function getExtension(file: File) {
    const name = file.name.toLowerCase();
    const index = name.lastIndexOf(".");

    return index >= 0 ? name.slice(index + 1) : "";
}

function isImageFile(file: File) {
    return ["jpg", "jpeg", "png", "webp"].includes(getExtension(file));
}

function isAudioFile(file: File) {
    return [
        "mp3", "aac", "m4a", "mp4", "wav", "wave",
        "ogg", "oga", "opus", "flac", "wma", "webm",
        "3gp", "3gpp", "amr", "awb", "3g2",
        "caf", "aif", "aiff",
    ].includes(getExtension(file));
}

function isAllowedFile(file: File) {
    const extension = getExtension(file);

    if (!ALLOWED_EXTENSIONS.includes(extension)) {
        return false;
    }

    const mime = file.type.toLowerCase();

    if (!mime || mime === "application/octet-stream") {
        return true;
    }

    if (isImageFile(file)) {
        return mime.startsWith("image/");
    }

    if (isAudioFile(file)) {
        return (
            mime.startsWith("audio/") ||
            mime === "application/ogg" ||
            mime === "application/octet-stream"
        );
    }

    return extension === "pdf" && mime === "application/pdf";
}

function getMediaType(file: File) {
    if (isImageFile(file)) return "image";
    if (isAudioFile(file)) return "audio";
    if (getExtension(file) === "pdf") return "pdf";

    return "document";
}

function getContentType(file: File): string {
    const extension = getExtension(file);

    return MIME_TYPES[extension] || "application/octet-stream";
}

/**
 * Nettoyage en cas d'échec de publication.
 */
async function cleanupDars(
    supabase: Awaited<ReturnType<typeof createClient>>,
    darsId: string,
    uploadedPaths: string[]
) {
    if (uploadedPaths.length > 0) {
        const { error } = await supabase.storage
            .from("apprentissage")
            .remove(uploadedPaths);

        if (error) {
            console.error("Erreur nettoyage Storage :", error);
        }
    }

    const { error } = await supabase
        .from("dars")
        .delete()
        .eq("id", darsId);

    if (error) {
        console.error("Erreur suppression Dars :", error);
    }
}

/**
 * PUBLICATION D'UN DARS
 */
export async function createDarsAction(
    _previousState: {
        error?: string;
        success?: string;
    },
    formData: FormData
) {
    let darsId: string | null = null;
    let uploadedPaths: string[] = [];

    try {
        const supabase = await createClient();

        // 1. Authentification
        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
            return {
                error: "Vous devez être connecté pour publier un Dars.",
            };
        }

        // 2. Vérification du membre
        const { data: member, error: memberError } = await supabase
            .from("member_directory")
            .select("membership_kind")
            .eq("id", user.id)
            .maybeSingle();

        if (memberError) {
            console.error("Erreur récupération membre :", memberError);

            return {
                error: "Impossible de vérifier votre statut de membre.",
            };
        }

        // 3. Vérification administrateur
        const { data: role, error: roleError } = await supabase
            .from("user_roles")
            .select("role")
            .eq("user_id", user.id)
            .eq("role", "admin")
            .maybeSingle();

        if (roleError) {
            console.error("Erreur récupération rôle :", roleError);

            return {
                error: "Impossible de vérifier vos autorisations.",
            };
        }

        const isAdmin = role?.role === "admin";

        const canPublish =
            member?.membership_kind === "membre" ||
            member?.membership_kind === "ancien" ||
            isAdmin;

        if (!canPublish) {
            return {
                error: "Votre statut ne vous permet pas de publier un Dars.",
            };
        }

        // 4. Informations du Dars
        const title = String(formData.get("title") ?? "").trim();

        const description = String(
            formData.get("description") ?? ""
        ).trim();

        if (title.length < 3 || title.length > 150) {
            return {
                error: "Le titre doit contenir entre 3 et 150 caractères.",
            };
        }

        if (description.length > 10000) {
            return {
                error: "La description ne peut pas dépasser 10 000 caractères.",
            };
        }

        // 5. Récupération des fichiers
        const files = formData
            .getAll("media")
            .filter(
                (item): item is File =>
                    item instanceof File && item.size > 0
            );

        // 6. Validation
        for (const file of files) {
            if (!isAllowedFile(file)) {
                return {
                    error: `Le format du fichier ${file.name} n'est pas autorisé.`,
                };
            }

            if (file.size > MAX_FILE_SIZE) {
                return {
                    error: `${file.name} dépasse la limite de 100 Mo.`,
                };
            }
        }

        // 7. Création du Dars
        const slug = `${slugify(title)}-${crypto.randomUUID().slice(0, 8)}`;

        const { data: dars, error: insertError } = await supabase
            .from("dars")
            .insert({
                title,
                slug,
                description: description || null,
                excerpt: description || "",
                author_id: user.id,
                is_published: true,
                published_at: new Date().toISOString(),
            })
            .select("id")
            .single();

        if (insertError || !dars) {
            console.error("Erreur création Dars :", insertError);

            return {
                error: "Impossible de publier le Dars. Vérifiez les autorisations.",
            };
        }

        darsId = dars.id;

        // 8. Préparation des médias
        const mediaRecords: MediaRecord[] = [];

        let firstImagePath: string | null = null;

        // 9. Upload des fichiers
        for (const file of files) {
            const extension = getExtension(file);

            const filePath =
                `${user.id}/${dars.id}/${crypto.randomUUID()}.${extension}`;

            const contentType = getContentType(file);

            const normalizedFile = file.slice(
                0,
                file.size,
                contentType
            );

            console.log("Upload média :", {
                name: file.name,
                originalMime: file.type,
                normalizedMime: normalizedFile.type,
                extension,
            });

            const { error: uploadError } = await supabase.storage
                .from("apprentissage")
                .upload(filePath, normalizedFile, {
                    contentType,
                    upsert: false,
                });

            if (uploadError) {
                console.error(
                    `Erreur upload ${file.name} :`,
                    uploadError
                );

                await cleanupDars(
                    supabase,
                    dars.id,
                    uploadedPaths
                );

                darsId = null;

                return {
                    error: `Échec de l'envoi de ${file.name}. Type MIME utilisé : ${contentType}. Vérifiez les types autorisés dans Supabase Storage.`,
                };
            }

            uploadedPaths.push(filePath);

            const { data: publicUrl } = supabase.storage
                .from("apprentissage")
                .getPublicUrl(filePath);

            const mediaType = getMediaType(file);

            if (mediaType === "image" && !firstImagePath) {
                firstImagePath = filePath;
            }

            mediaRecords.push({
                dars_id: dars.id,
                media_type: mediaType,
                file_name: file.name,
                file_url: publicUrl.publicUrl,
                file_path: filePath,
                file_size: file.size,
            });
        }

        // 10. Enregistrement des médias
        if (mediaRecords.length > 0) {
            const { error: mediaError } = await supabase
                .from("dars_media")
                .insert(mediaRecords);

            if (mediaError) {
                console.error("Erreur enregistrement médias :", mediaError);

                await cleanupDars(
                    supabase,
                    dars.id,
                    uploadedPaths
                );

                darsId = null;

                return {
                    error: "Impossible d'enregistrer les pièces jointes.",
                };
            }
        }

        // 11. Image de couverture
        if (firstImagePath) {
            const { error: coverError } = await supabase
                .from("dars")
                .update({
                    cover_image_path: firstImagePath,
                })
                .eq("id", dars.id);

            if (coverError) {
                console.error("Erreur image de couverture :", coverError);
            }
        }

        // 12. Actualisation
        revalidatePath("/apprentissage");
        revalidatePath(`/apprentissage/${slug}`);

        return {
            success: "Votre Dars a été publié avec succès !",
        };

    } catch (error) {
        console.error("Erreur inattendue publication Dars :", error);

        if (darsId) {
            try {
                const supabase = await createClient();

                await cleanupDars(
                    supabase,
                    darsId,
                    uploadedPaths
                );
            } catch (cleanupError) {
                console.error("Erreur nettoyage final :", cleanupError);
            }
        }

        return {
            error: "Une erreur inattendue est survenue pendant la publication.",
        };
    }
}

/**
 * SUPPRESSION D'UN DARS
 * Autorisation : auteur du Dars ou administrateur.
 */
export async function deleteDarsAction(
    _previousState: DeleteDarsState,
    formData: FormData
): Promise<DeleteDarsState> {
    try {
        const supabase = await createClient();

        // 1. Vérification de la session
        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
            return {
                error: "Vous devez être connecté pour supprimer un Dars.",
            };
        }

        const darsId = String(formData.get("darsId") ?? "").trim();

        if (!darsId) {
            return {
                error: "Identifiant du Dars manquant.",
            };
        }

        // 2. Vérification du rôle administrateur
        const { data: role, error: roleError } = await supabase
            .from("user_roles")
            .select("role")
            .eq("user_id", user.id)
            .eq("role", "admin")
            .maybeSingle();

        if (roleError) {
            console.error("Erreur vérification administrateur :", roleError);

            return {
                error: "Impossible de vérifier vos autorisations.",
            };
        }

        const isAdmin = role?.role === "admin";

        // 3. Récupération du Dars
        const { data: dars, error: darsError } = await supabase
            .from("dars")
            .select("id, slug, author_id")
            .eq("id", darsId)
            .maybeSingle();

        if (darsError || !dars) {
            console.error("Dars introuvable :", darsError);

            return {
                error: "Ce Dars est introuvable ou n'est plus disponible.",
            };
        }

        // 4. Contrôle des autorisations
        if (!isAdmin && dars.author_id !== user.id) {
            return {
                error: "Vous n'avez pas l'autorisation de supprimer ce Dars.",
            };
        }

        // 5. Récupération des fichiers associés
        const { data: media, error: mediaError } = await supabase
            .from("dars_media")
            .select("file_path")
            .eq("dars_id", darsId);

        if (mediaError) {
            console.error("Erreur récupération des médias :", mediaError);

            return {
                error: "Impossible de récupérer les fichiers associés.",
            };
        }

        const filePaths = (media ?? [])
            .map((item) => item.file_path)
            .filter((path): path is string => Boolean(path));

        // 6. Suppression du Dars dans la base de données.
        // La relation dars_media doit être configurée avec ON DELETE CASCADE.
        const { data: deletedDars, error: deleteError } = await supabase
            .from("dars")
            .delete()
            .eq("id", darsId)
            .select("id")
            .maybeSingle();

        if (deleteError || !deletedDars) {
            console.error("Erreur suppression Dars :", deleteError);

            return {
                error: "La suppression a échoué. Vérifiez les autorisations de la base de données.",
            };
        }

        // 7. Suppression des fichiers Storage
        if (filePaths.length > 0) {
            const { error: storageError } = await supabase.storage
                .from("apprentissage")
                .remove(filePaths);

            if (storageError) {
                console.error(
                    "Dars supprimé, mais erreur de nettoyage Storage :",
                    storageError
                );

                revalidatePath("/apprentissage");

                return {
                    success: "Le Dars a été supprimé, mais certains fichiers doivent encore être nettoyés dans Supabase Storage.",
                };
            }
        }

        // 8. Actualisation
        revalidatePath("/apprentissage");
        revalidatePath(`/apprentissage/${dars.slug}`);

        return {
            success: "Le Dars et ses fichiers ont été supprimés avec succès.",
        };

    } catch (error) {
        console.error("Erreur inattendue suppression Dars :", error);

        return {
            error: "Une erreur inattendue est survenue pendant la suppression.",
        };
    }
}