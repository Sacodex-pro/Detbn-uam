"use client";

import {
    useEffect,
    useRef,
    useState,
    type ChangeEvent,
    type FormEvent,
} from "react";

import {
    FileText,
    ImagePlus,
    Music,
    Plus,
    Send,
    ChevronLeft,
    ChevronRight,
    CheckCircle2,
    X,
    FileAudio,
    FileImage,
    File,
    LoaderCircle,
    UploadCloud,
} from "lucide-react";

import * as tus from "tus-js-client";

import {
    cancelDarsAction,
    finalizeDarsAction,
    prepareDarsAction,
    type DarsUploadFile,
} from "@/app/(dashboard)/apprentissage/actions";

import { createClient } from "@/lib/supabase/client";

type UploadProgress = {
    name: string;
    progress: number;
    status: "waiting" | "uploading" | "done";
};

const MAX_FILE_SIZE = 100 * 1024 * 1024;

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

const champ =
    "w-full rounded-xl border border-[#DCE8E1] bg-white px-4 py-3.5 text-sm text-[#183B2D] outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100";

const etiquette =
    "mb-3 block text-lg font-extrabold text-[#064E3B]";

const bouton =
    "inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#047857] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#064E3B]";

const retour =
    "inline-flex cursor-pointer items-center gap-2 py-3 text-sm font-bold text-[#064E3B]";

const STYLES = `
    @keyframes glisse {
        from {
            opacity: 0;
            transform: translateX(25px);
        }
        to {
            opacity: 1;
            transform: translateX(0);
        }
    }

    .etape {
        display: none;
    }

    form:has(#dars-e1:checked) .dars-e1,
    form:has(#dars-e2:checked) .dars-e2,
    form:has(#dars-e3:checked) .dars-e3 {
        display: block;
        animation: glisse .35s ease-out;
    }

    @media (prefers-reduced-motion: reduce) {
        .etape {
            animation: none !important;
        }
    }
`;

function formatSize(bytes: number) {
    if (bytes < 1024) {
        return `${bytes} octets`;
    }

    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1)} Ko`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} Mo`;
}

function getExtension(fileName: string) {
    const index = fileName.lastIndexOf(".");

    return index >= 0
        ? fileName.slice(index + 1).toLowerCase()
        : "";
}

function getContentType(file: File) {
    return MIME_TYPES[getExtension(file.name)] || "application/octet-stream";
}

function getFileIcon(file: File) {
    const extension = getExtension(file.name);

    if (IMAGE_EXTENSIONS.includes(extension)) {
        return FileImage;
    }

    if (AUDIO_EXTENSIONS.includes(extension)) {
        return FileAudio;
    }

    if (extension === "pdf") {
        return FileText;
    }

    return File;
}

function getFileColor(file: File) {
    const extension = getExtension(file.name);

    if (IMAGE_EXTENSIONS.includes(extension)) {
        return "bg-blue-50 text-blue-600";
    }

    if (AUDIO_EXTENSIONS.includes(extension)) {
        return "bg-purple-50 text-purple-600";
    }

    return "bg-emerald-50 text-emerald-700";
}

function createStoragePath(
    userId: string,
    darsId: string,
    file: File
) {
    const extension = getExtension(file.name);

    return `${userId}/${darsId}/${crypto.randomUUID()}.${extension}`;
}

function uploadFileWithTus(
    file: File,
    filePath: string,
    accessToken: string,
    onProgress: (percentage: number) => void
): Promise<void> {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
        return Promise.reject(
            new Error("Configuration Supabase manquante.")
        );
    }

    const contentType = getContentType(file);

    const normalizedFile = file.slice(
        0,
        file.size,
        contentType
    );

    return new Promise((resolve, reject) => {
        const upload = new tus.Upload(normalizedFile, {
            endpoint: `${supabaseUrl}/storage/v1/upload/resumable`,

            retryDelays: [
                0,
                3000,
                5000,
                10000,
                20000,
            ],

            headers: {
                authorization: `Bearer ${accessToken}`,
                apikey: supabaseKey,
            },

            metadata: {
                bucketName: "apprentissage",
                objectName: filePath,
                contentType,
                cacheControl: "3600",
            },

            chunkSize: 6 * 1024 * 1024,

            onError(error) {
                reject(error);
            },

            onProgress(bytesUploaded, bytesTotal) {
                const percentage = bytesTotal > 0
                    ? Math.round((bytesUploaded / bytesTotal) * 100)
                    : 0;

                onProgress(percentage);
            },

            onSuccess() {
                onProgress(100);
                resolve();
            },
        });

        // On ne reprend volontairement pas d'anciennes sessions TUS.
        upload.start();
    });
}

export function DarsForm() {
    const formRef = useRef<HTMLFormElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
    const [fileError, setFileError] = useState("");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState<UploadProgress[]>([]);
    const [overallProgress, setOverallProgress] = useState(0);
    const [currentUploadName, setCurrentUploadName] = useState("");

    const isBusy = uploading;

    const synchronizeFiles = (files: File[]) => {
        const dataTransfer = new DataTransfer();

        files.forEach((file) => {
            dataTransfer.items.add(file);
        });

        if (fileInputRef.current) {
            fileInputRef.current.files = dataTransfer.files;
        }
    };

    const handleFiles = (event: ChangeEvent<HTMLInputElement>) => {
        const incomingFiles = Array.from(
            event.currentTarget.files ?? []
        );

        if (!incomingFiles.length) return;

        const currentFiles = [...selectedFiles];

        const validFiles: File[] = [];
        const errors: string[] = [];

        for (const file of incomingFiles) {
            const extension = getExtension(file.name);

            if (!ALLOWED_EXTENSIONS.includes(extension)) {
                errors.push(`${file.name} : format non autorisé.`);
                continue;
            }

            if (file.size > MAX_FILE_SIZE) {
                errors.push(`${file.name} dépasse 100 Mo.`);
                continue;
            }

            if (file.size <= 0) {
                errors.push(`${file.name} est vide.`);
                continue;
            }

            const alreadyExists = currentFiles.some(
                (existing) =>
                    existing.name === file.name &&
                    existing.size === file.size &&
                    existing.lastModified === file.lastModified
            );

            if (!alreadyExists) {
                validFiles.push(file);
            }
        }

        const updatedFiles = [...currentFiles, ...validFiles];

        setSelectedFiles(updatedFiles);
        setFileError(errors.join(" "));
        setError("");

        synchronizeFiles(updatedFiles);

        // Permet de sélectionner à nouveau le même fichier.
        event.currentTarget.value = "";
    };

    const removeFile = (index: number) => {
        const updatedFiles = selectedFiles.filter(
            (_, fileIndex) => fileIndex !== index
        );

        setSelectedFiles(updatedFiles);
        synchronizeFiles(updatedFiles);
        setFileError("");
    };

    const resetForm = () => {
        formRef.current?.reset();

        setSelectedFiles([]);
        setFileError("");
        setError("");
        setSuccess("");
        setUploadProgress([]);
        setOverallProgress(0);
        setCurrentUploadName("");

        synchronizeFiles([]);

        const firstStep = document.getElementById(
            "dars-e1"
        ) as HTMLInputElement | null;

        if (firstStep) {
            firstStep.checked = true;
        }

        const popover = document.getElementById(
            "fenetre-dars"
        ) as HTMLElement & {
            hidePopover?: () => void;
        };

        popover?.hidePopover?.();
    };

    useEffect(() => {
        if (!success) return;

        const timer = window.setTimeout(() => {
            resetForm();
        }, 1800);

        return () => window.clearTimeout(timer);
    }, [success]);

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (uploading) return;

        setError("");
        setSuccess("");
        setFileError("");

        const formData = new FormData(event.currentTarget);

        const title = String(formData.get("title") ?? "").trim();
        const description = String(formData.get("description") ?? "").trim();

        if (title.length < 3 || title.length > 150) {
            setError("Le titre doit contenir entre 3 et 150 caractères.");
            return;
        }

        if (description.length > 10000) {
            setError("La description ne peut pas dépasser 10 000 caractères.");
            return;
        }

        if (fileError) {
            setError("Corrigez les erreurs concernant les fichiers sélectionnés.");
            return;
        }

        setUploading(true);

        let darsId: string | null = null;
        let uploadedPaths: string[] = [];

        try {
            // 1. Préparation du Dars côté serveur.
            const prepared = await prepareDarsAction(
                title,
                description
            );

            if (prepared.error || !prepared.darsId) {
                throw new Error(
                    prepared.error || "Impossible de préparer le Dars."
                );
            }

            darsId = prepared.darsId;

            // 2. Récupération de la session Supabase dans le navigateur.
            const supabase = createClient();

            const {
                data: { session },
                error: sessionError,
            } = await supabase.auth.getSession();

            if (sessionError || !session?.access_token || !session.user) {
                throw new Error(
                    "Votre session a expiré. Reconnectez-vous."
                );
            }

            const userId = session.user.id;

            const totalBytes = selectedFiles.reduce(
                (total, file) => total + file.size,
                0
            );

            let completedBytes = 0;

            const progressItems: UploadProgress[] = selectedFiles.map(
                (file) => ({
                    name: file.name,
                    progress: 0,
                    status: "waiting",
                })
            );

            setUploadProgress(progressItems);

            const uploadedFiles: DarsUploadFile[] = [];

            // 3. Envoi direct vers Supabase Storage avec TUS.
            for (let index = 0; index < selectedFiles.length; index++) {
                const file = selectedFiles[index];

                const filePath = createStoragePath(
                    userId,
                    darsId,
                    file
                );

                // On conserve le chemin même si le transfert échoue :
                // l'action d'annulation pourra nettoyer le fichier.
                uploadedPaths.push(filePath);

                setCurrentUploadName(file.name);

                setUploadProgress((previous) =>
                    previous.map((item, itemIndex) =>
                        itemIndex === index
                            ? {
                                ...item,
                                status: "uploading",
                            }
                            : item
                    )
                );

                let lastUploadedBytes = 0;

                await uploadFileWithTus(
                    file,
                    filePath,
                    session.access_token,
                    (percentage) => {
                        const currentBytes = Math.round(
                            (percentage / 100) * file.size
                        );

                        const difference = currentBytes - lastUploadedBytes;

                        lastUploadedBytes = currentBytes;

                        const totalUploaded = Math.min(
                            totalBytes,
                            completedBytes + currentBytes
                        );

                        setOverallProgress(
                            totalBytes > 0
                                ? Math.min(
                                    100,
                                    Math.round(
                                        (totalUploaded / totalBytes) * 100
                                    )
                                )
                                : 100
                        );

                        setUploadProgress((previous) =>
                            previous.map((item, itemIndex) =>
                                itemIndex === index
                                    ? {
                                        ...item,
                                        progress: percentage,
                                        status: percentage >= 100
                                            ? "done"
                                            : "uploading",
                                    }
                                    : item
                            )
                        );

                        void difference;
                    }
                );

                completedBytes += file.size;

                setOverallProgress(
                    totalBytes > 0
                        ? Math.round((completedBytes / totalBytes) * 100)
                        : 100
                );

                uploadedFiles.push({
                    fileName: file.name,
                    filePath,
                    fileSize: file.size,
                });
            }

            // 4. Publication définitive après vérification des fichiers.
            const finalized = await finalizeDarsAction(
                darsId,
                uploadedFiles
            );

            if (finalized.error) {
                throw new Error(finalized.error);
            }

            setOverallProgress(100);
            setSuccess(
                finalized.success || "Votre Dars a été publié avec succès !"
            );
        } catch (uploadError) {
            console.error("Erreur publication Dars :", uploadError);

            const message = uploadError instanceof Error
                ? uploadError.message
                : "Une erreur est survenue pendant la publication.";

            setError(message);

            // 5. Nettoyage du brouillon et des fichiers en cas d'échec.
            if (darsId) {
                const cancelled = await cancelDarsAction(
                    darsId,
                    uploadedPaths
                );

                if (cancelled.error) {
                    console.error(
                        "Erreur nettoyage brouillon :",
                        cancelled.error
                    );
                }
            }

            setUploadProgress([]);
            setOverallProgress(0);
            setCurrentUploadName("");
        } finally {
            setUploading(false);
        }
    };

    return (
        <>
            <style>{STYLES}</style>

            <form
                ref={formRef}
                onSubmit={handleSubmit}
                className="space-y-5"
            >
                {/* INDICATEUR DES ÉTAPES */}

                <div className="flex gap-3">
                    {[1, 2, 3].map((number) => (
                        <input
                            key={number}
                            id={`dars-e${number}`}
                            type="radio"
                            name="dars_etape"
                            defaultChecked={number === 1}
                            aria-label={`Étape ${number} sur 3`}
                            disabled={isBusy}
                            className="h-2 flex-1 cursor-pointer appearance-none rounded-full bg-emerald-100 transition-colors checked:bg-amber-500"
                        />
                    ))}
                </div>

                <p className="text-center text-xs font-semibold text-[#64748B]">
                    3 étapes pour publier votre Dars
                </p>

                {/* ÉTAPE 1 : TITRE */}

                <div className="etape dars-e1 mt-6">
                    <label
                        htmlFor="dars-title"
                        className={etiquette}
                    >
                        Quel est le titre de votre Dars ?
                    </label>

                    <input
                        id="dars-title"
                        name="title"
                        type="text"
                        required
                        minLength={3}
                        maxLength={150}
                        disabled={isBusy}
                        placeholder="Exemple : Les enseignements du Zikr"
                        className={champ}
                    />

                    <p className="mt-2 text-xs text-[#94A3A0]">
                        Entre 3 et 150 caractères.
                    </p>

                    <div className="mt-6 flex justify-end">
                        <label
                            htmlFor="dars-e2"
                            className={bouton}
                        >
                            Suivant
                            <ChevronRight size={17} />
                        </label>
                    </div>
                </div>

                {/* ÉTAPE 2 : DESCRIPTION */}

                <div className="etape dars-e2 mt-6">
                    <label
                        htmlFor="dars-description"
                        className={etiquette}
                    >
                        Décrivez votre Dars
                    </label>

                    <textarea
                        id="dars-description"
                        name="description"
                        rows={6}
                        maxLength={10000}
                        disabled={isBusy}
                        placeholder="Présentez votre enseignement, ses objectifs ou les informations utiles..."
                        className={`${champ} resize-y leading-7`}
                    />

                    <p className="mt-2 text-xs text-[#64748B]">
                        Description facultative.
                    </p>

                    <div className="mt-6 flex justify-between">
                        <label
                            htmlFor="dars-e1"
                            className={retour}
                        >
                            <ChevronLeft size={17} />
                            Retour
                        </label>

                        <label
                            htmlFor="dars-e3"
                            className={bouton}
                        >
                            Suivant
                            <ChevronRight size={17} />
                        </label>
                    </div>
                </div>

                {/* ÉTAPE 3 : FICHIERS */}

                <div className="etape dars-e3 mt-6">
                    <p className={etiquette}>
                        Ajoutez vos fichiers
                    </p>

                    <p className="mb-4 text-sm leading-6 text-[#64748B]">
                        Ajoutez plusieurs photos, fichiers audio et
                        documents PDF à votre Dars.
                    </p>

                    <div className="rounded-2xl border border-dashed border-[#C9DCD0] bg-[#F8FBF9] p-5">
                        <label
                            htmlFor="dars-media"
                            className={`flex flex-col items-center justify-center rounded-xl border border-[#DCE7E1] bg-white p-6 text-center transition ${isBusy
                                    ? "cursor-not-allowed opacity-50"
                                    : "cursor-pointer hover:border-[#059669] hover:bg-emerald-50"
                                }`}
                        >
                            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-[#059669]">
                                <Plus size={27} />
                            </div>

                            <span className="text-sm font-bold text-[#064E3B]">
                                Sélectionner des fichiers
                            </span>

                            <span className="mt-2 text-xs leading-6 text-[#64748B]">
                                JPG, PNG, WEBP, MP3, AAC, M4A, WAV,
                                OGG, OPUS, FLAC, WMA et PDF
                            </span>

                            <input
                                ref={fileInputRef}
                                id="dars-media"
                                type="file"
                                multiple
                                accept="image/*,audio/*,application/pdf"
                                onChange={handleFiles}
                                disabled={isBusy}
                                className="sr-only"
                            />
                        </label>

                        <p className="mt-4 text-center text-xs font-semibold text-[#64748B]">
                            Taille maximale : 100 Mo par fichier.
                        </p>

                        <div className="mt-5 grid grid-cols-3 gap-3 text-center text-xs text-[#64748B]">
                            <div className="rounded-xl bg-white p-3">
                                <ImagePlus
                                    className="mx-auto mb-2 text-emerald-600"
                                    size={23}
                                />
                                Photos
                            </div>

                            <div className="rounded-xl bg-white p-3">
                                <Music
                                    className="mx-auto mb-2 text-emerald-600"
                                    size={23}
                                />
                                Audios
                            </div>

                            <div className="rounded-xl bg-white p-3">
                                <FileText
                                    className="mx-auto mb-2 text-emerald-600"
                                    size={23}
                                />
                                PDF
                            </div>
                        </div>
                    </div>

                    {fileError && (
                        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                            {fileError}
                        </div>
                    )}

                    {/* FICHIERS SÉLECTIONNÉS */}

                    {selectedFiles.length > 0 && (
                        <div className="mt-6">
                            <div className="mb-3 flex items-center justify-between">
                                <h3 className="text-sm font-bold text-[#064E3B]">
                                    Fichiers sélectionnés
                                </h3>

                                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">
                                    {selectedFiles.length} fichier(s)
                                </span>
                            </div>

                            <div className="space-y-3">
                                {selectedFiles.map((file, index) => {
                                    const Icon = getFileIcon(file);

                                    return (
                                        <div
                                            key={`${file.name}-${file.lastModified}-${index}`}
                                            className="flex items-center gap-3 rounded-xl border border-[#E2EDE6] bg-white p-3 shadow-sm"
                                        >
                                            <div
                                                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${getFileColor(file)}`}
                                            >
                                                <Icon size={22} />
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-semibold text-[#183B2D]">
                                                    {file.name}
                                                </p>

                                                <p className="mt-1 text-xs text-[#94A3A0]">
                                                    {formatSize(file.size)}
                                                </p>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => removeFile(index)}
                                                disabled={isBusy}
                                                aria-label={`Retirer ${file.name}`}
                                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-red-500 transition hover:bg-red-50 disabled:opacity-40"
                                            >
                                                <X size={19} />
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>

                            <p className="mt-3 text-xs text-emerald-700">
                                Tous ces fichiers seront joints à votre Dars.
                            </p>
                        </div>
                    )}

                    {/* PROGRESSION DES TRANSFERTS */}

                    {uploading && (
                        <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                            <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2 text-sm font-bold text-[#064E3B]">
                                    <UploadCloud size={19} />
                                    Envoi des fichiers
                                </div>

                                <span className="text-lg font-extrabold text-emerald-700">
                                    {overallProgress} %
                                </span>
                            </div>

                            <div
                                className="mt-3 h-3 overflow-hidden rounded-full bg-emerald-100"
                                role="progressbar"
                                aria-valuenow={overallProgress}
                                aria-valuemin={0}
                                aria-valuemax={100}
                            >
                                <div
                                    className="h-full rounded-full bg-emerald-600 transition-all duration-200"
                                    style={{
                                        width: `${overallProgress}%`,
                                    }}
                                />
                            </div>

                            {currentUploadName && (
                                <p className="mt-3 truncate text-xs font-semibold text-emerald-800">
                                    Fichier en cours : {currentUploadName}
                                </p>
                            )}

                            <div className="mt-4 space-y-3">
                                {uploadProgress.map((item, index) => (
                                    <div key={`${item.name}-${index}`}>
                                        <div className="mb-1 flex items-center justify-between gap-3">
                                            <span className="truncate text-xs font-medium text-[#52625C]">
                                                {item.name}
                                            </span>

                                            <span className="shrink-0 text-xs font-bold text-emerald-700">
                                                {item.status === "done"
                                                    ? "Terminé"
                                                    : `${item.progress} %`}
                                            </span>
                                        </div>

                                        <div className="h-1.5 overflow-hidden rounded-full bg-emerald-100">
                                            <div
                                                className="h-full rounded-full bg-emerald-600 transition-all duration-200"
                                                style={{
                                                    width: `${item.progress}%`,
                                                }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <p className="mt-4 flex items-center gap-2 text-xs font-medium text-emerald-800">
                                <LoaderCircle
                                    size={15}
                                    className="animate-spin"
                                />
                                Ne fermez pas cette fenêtre pendant l'envoi.
                            </p>
                        </div>
                    )}

                    {/* ERREUR */}

                    {error && (
                        <div
                            role="alert"
                            className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                        >
                            {error}
                        </div>
                    )}

                    {/* SUCCÈS */}

                    {success && (
                        <div
                            role="status"
                            className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-700"
                        >
                            <CheckCircle2 size={19} />
                            {success}
                        </div>
                    )}

                    {/* BOUTONS */}

                    <div className="mt-6 flex items-center justify-between gap-3">
                        <label
                            htmlFor="dars-e2"
                            className={`${retour} ${isBusy ? "pointer-events-none opacity-40" : ""}`}
                        >
                            <ChevronLeft size={17} />
                            Retour
                        </label>

                        <button
                            type="submit"
                            disabled={isBusy}
                            className={`${bouton} disabled:cursor-not-allowed disabled:opacity-50`}
                        >
                            {uploading ? (
                                <>
                                    <LoaderCircle
                                        size={17}
                                        className="animate-spin"
                                    />
                                    Envoi {overallProgress} %
                                </>
                            ) : (
                                <>
                                    <Send size={16} />
                                    Publier le Dars
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </form>
        </>
    );
}