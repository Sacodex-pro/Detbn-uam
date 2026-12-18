"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

const MAX_FILE_SIZE = 100 * 1024 * 1024;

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

const IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "webp"];

const AUDIO_EXTENSIONS = [
    "mp3", "aac", "m4a", "mp4", "wav", "wave",
    "ogg", "oga", "opus", "flac", "wma", "webm",
    "3gp", "3gpp", "amr", "awb", "3g2",
    "caf", "aif", "aiff",
];

const ALLOWED_EXTENSIONS = [
    ...IMAGE_EXTENSIONS,
    ...AUDIO_EXTENSIONS,
    "pdf",
];

export type DeleteDarsState = {
    error?: string;
    success?: string;
};

export type DarsUploadFile = {
    fileName: string;
    filePath: string;
    fileSize: number;
};

export type DarsActionResult = {
    error?: string;
    success?: string;
};

export type PrepareDarsResult = DarsActionResult & {
    darsId?: string;
    slug?: string;
};

function slugify(value: string) {
    return value
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

function getExtension(fileName: string) {
    const index = fileName.lastIndexOf(".");

    return index >= 0
        ? fileName.slice(index + 1).toLowerCase()
        : "";
}

function getMediaType(fileName: string) {
    const extension = getExtension(fileName);

    if (IMAGE_EXTENSIONS.includes(extension)) {
        return "image";
    }

    if (AUDIO_EXTENSIONS.includes(extension)) {
        return "audio";
    }

    if (extension === "pdf") {
        return "pdf";
    }

    return "document";
}

function isValidFileName(fileName: string) {
    const extension = getExtension(fileName);

    return (
        fileName.length > 0 &&
        fileName.length <= 255 &&
        ALLOWED_EXTENSIONS.includes(extension)
    );
}

function isValidStoragePath(
    path: string,
    userId: string,
    darsId: string
) {
    return (
        typeof path === "string" &&
        path.startsWith(`${userId}/${darsId}/`) &&
        path.length <= 500 &&
        !path.includes("..")
    );
}

async function checkPublishPermission(
    supabase: Awaited<ReturnType<typeof createClient>>,
    userId: string
) {
    const { data: member, error: memberError } = await supabase
        .from("member_directory")
        .select("membership_kind")
        .eq("id", userId)
        .maybeSingle();

    if (memberError) {
        console.error("Erreur récupération membre :", memberError);

        return {
            allowed: false,
            error: "Impossible de vérifier votre statut de membre.",
        };
    }

    const { data: role, error: roleError } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId)
        .eq("role", "admin")
        .maybeSingle();

    if (roleError) {
        console.error("Erreur récupération rôle :", roleError);

        return {
            allowed: false,
            error: "Impossible de vérifier vos autorisations.",
        };
    }

    const allowed =
        member?.membership_kind === "membre" ||
        member?.membership_kind === "ancien" ||
        role?.role === "admin";

    return {
        allowed,
        error: allowed
            ? undefined
            : "Votre statut ne vous permet pas de publier un Dars.",
    };
}

/**
 * ÉTAPE 1 : création d'un brouillon non publié.
 */
export async function prepareDarsAction(
    titleValue: string,
    descriptionValue: string
): Promise<PrepareDarsResult> {
    try {
        const supabase = await createClient();

        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
            return {
                error: "Vous devez être connecté pour publier un Dars.",
            };
        }

        const permission = await checkPublishPermission(
            supabase,
            user.id
        );

        if (!permission.allowed) {
            return {
                error: permission.error,
            };
        }

        const title = String(titleValue ?? "").trim();
        const description = String(descriptionValue ?? "").trim();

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

        const slug =
            `${slugify(title)}-${crypto.randomUUID().slice(0, 8)}`;

        const { data: dars, error: insertError } = await supabase
            .from("dars")
            .insert({
                title,
                slug,
                description: description || null,
                excerpt: description || "",
                author_id: user.id,
                is_published: false,
                published_at: null,
            })
            .select("id, slug")
            .single();

        if (insertError || !dars) {
            console.error("Erreur création brouillon Dars :", insertError);

            return {
                error: "Impossible de préparer la publication du Dars.",
            };
        }

        return {
            success: "Brouillon créé.",
            darsId: dars.id,
            slug: dars.slug,
        };
    } catch (error) {
        console.error("Erreur préparation Dars :", error);

        return {
            error: "Une erreur est survenue pendant la préparation du Dars.",
        };
    }
}

/**
 * ÉTAPE 2 : vérification des fichiers et publication du Dars.
 */
export async function finalizeDarsAction(
    darsIdValue: string,
    uploadedFiles: DarsUploadFile[]
): Promise<DarsActionResult> {
    try {
        const supabase = await createClient();

        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
            return {
                error: "Votre session a expiré. Reconnectez-vous.",
            };
        }

        const permission = await checkPublishPermission(
            supabase,
            user.id
        );

        if (!permission.allowed) {
            return {
                error: permission.error,
            };
        }

        const darsId = String(darsIdValue ?? "").trim();

        if (!darsId) {
            return {
                error: "Identifiant du Dars manquant.",
            };
        }

        if (!Array.isArray(uploadedFiles) || uploadedFiles.length > 100) {
            return {
                error: "La liste des fichiers est invalide.",
            };
        }

        const { data: dars, error: darsError } = await supabase
            .from("dars")
            .select("id, slug, author_id, is_published")
            .eq("id", darsId)
            .eq("author_id", user.id)
            .maybeSingle();

        if (darsError || !dars) {
            console.error("Brouillon Dars introuvable :", darsError);

            return {
                error: "Le brouillon est introuvable ou inaccessible.",
            };
        }

        if (dars.is_published) {
            return {
                error: "Ce Dars a déjà été publié.",
            };
        }

        const seenPaths = new Set<string>();

        const mediaRecords = [];

        let firstImagePath: string | null = null;

        for (const file of uploadedFiles) {
            if (
                !file ||
                typeof file.fileName !== "string" ||
                typeof file.filePath !== "string" ||
                typeof file.fileSize !== "number"
            ) {
                return {
                    error: "Les informations d'un fichier sont invalides.",
                };
            }

            if (!isValidFileName(file.fileName)) {
                return {
                    error: `Le format de ${file.fileName} n'est pas autorisé.`,
                };
            }

            if (
                !Number.isFinite(file.fileSize) ||
                file.fileSize <= 0 ||
                file.fileSize > MAX_FILE_SIZE
            ) {
                return {
                    error: `${file.fileName} dépasse la limite de 100 Mo ou possède une taille invalide.`,
                };
            }

            if (
                !isValidStoragePath(
                    file.filePath,
                    user.id,
                    darsId
                )
            ) {
                return {
                    error: "Le chemin d'un fichier est invalide.",
                };
            }

            if (seenPaths.has(file.filePath)) {
                return {
                    error: "Un même fichier apparaît plusieurs fois.",
                };
            }

            seenPaths.add(file.filePath);

            const { data: storedFile, error: storageError } =
                await supabase.storage
                    .from("apprentissage")
                    .info(file.filePath);

            if (storageError || !storedFile) {
                console.error(
                    "Fichier introuvable dans Storage :",
                    file.filePath,
                    storageError
                );

                return {
                    error: `Le fichier ${file.fileName} n'a pas été correctement envoyé.`,
                };
            }

            const mediaType = getMediaType(file.fileName);

            if (mediaType === "image" && !firstImagePath) {
                firstImagePath = file.filePath;
            }

            const { data: publicUrl } = supabase.storage
                .from("apprentissage")
                .getPublicUrl(file.filePath);

            mediaRecords.push({
                dars_id: darsId,
                media_type: mediaType,
                file_name: file.fileName,
                file_url: publicUrl.publicUrl,
                file_path: file.filePath,
                file_size: file.fileSize,
            });
        }

        if (mediaRecords.length > 0) {
            const { error: mediaError } = await supabase
                .from("dars_media")
                .insert(mediaRecords);

            if (mediaError) {
                console.error("Erreur enregistrement médias :", mediaError);

                return {
                    error: "Impossible d'enregistrer les pièces jointes.",
                };
            }
        }

        const updateData: Record<string, unknown> = {
            is_published: true,
            published_at: new Date().toISOString(),
        };

        if (firstImagePath) {
            updateData.cover_image_path = firstImagePath;
        }

        const { error: publishError } = await supabase
            .from("dars")
            .update(updateData)
            .eq("id", darsId)
            .eq("author_id", user.id)
            .eq("is_published", false);

        if (publishError) {
            console.error("Erreur publication Dars :", publishError);

            return {
                error: "Les fichiers ont été envoyés, mais la publication a échoué.",
            };
        }

        revalidatePath("/apprentissage");
        revalidatePath(`/apprentissage/${dars.slug}`);

        return {
            success: "Votre Dars a été publié avec succès !",
        };
    } catch (error) {
        console.error("Erreur finalisation Dars :", error);

        return {
            error: "Une erreur inattendue est survenue pendant la publication.",
        };
    }
}

/**
 * ÉTAPE 3 : annulation et nettoyage du brouillon.
 */
export async function cancelDarsAction(
    darsIdValue: string,
    uploadedPathsValue: string[]
): Promise<DarsActionResult> {
    try {
        const supabase = await createClient();

        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
            return {
                error: "Vous devez être connecté pour annuler cette opération.",
            };
        }

        const darsId = String(darsIdValue ?? "").trim();

        if (!darsId) {
            return {
                error: "Identifiant du Dars manquant.",
            };
        }

        const { data: dars, error: darsError } = await supabase
            .from("dars")
            .select("id, author_id, is_published")
            .eq("id", darsId)
            .eq("author_id", user.id)
            .maybeSingle();

        if (darsError || !dars) {
            return {
                error: "Le brouillon à annuler est introuvable.",
            };
        }

        if (dars.is_published) {
            return {
                error: "Ce Dars est déjà publié et ne peut pas être annulé.",
            };
        }

        const paths = Array.isArray(uploadedPathsValue)
            ? uploadedPathsValue.filter(
                (path): path is string =>
                    typeof path === "string" &&
                    isValidStoragePath(path, user.id, darsId)
            )
            : [];

        if (paths.length > 0) {
            const { error: removeError } = await supabase.storage
                .from("apprentissage")
                .remove([...new Set(paths)]);

            if (removeError) {
                console.error("Erreur nettoyage fichiers Dars :", removeError);
            }
        }

        const { error: deleteError } = await supabase
            .from("dars")
            .delete()
            .eq("id", darsId)
            .eq("author_id", user.id)
            .eq("is_published", false);

        if (deleteError) {
            console.error("Erreur suppression brouillon Dars :", deleteError);

            return {
                error: "Impossible de supprimer le brouillon.",
            };
        }

        revalidatePath("/apprentissage");

        return {
            success: "Publication annulée.",
        };
    } catch (error) {
        console.error("Erreur annulation Dars :", error);

        return {
            error: "Une erreur est survenue pendant l'annulation.",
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

        if (!isAdmin && dars.author_id !== user.id) {
            return {
                error: "Vous n'avez pas l'autorisation de supprimer ce Dars.",
            };
        }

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