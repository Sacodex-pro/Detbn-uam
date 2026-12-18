"use client";

import {
    useEffect,
    useRef,
    useState,
} from "react";

import {
    AudioLines,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    FileAudio,
    ImagePlus,
    LoaderCircle,
    Music2,
    Plus,
    Sparkles,
    UserRound,
    X,
    ShieldCheck,
    Upload,
} from "lucide-react";

import { Upload as TusUpload } from "tus-js-client";

import { createClient } from "@/lib/supabase/client";

import {
    prepareZikrAction,
    finalizeZikrAction,
    cancelZikrAction,
} from "@/app/(dashboard)/zikr/actions";

type MessageState = {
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

const steps = [
    {
        number: 1,
        title: "Récitant",
        description: "Identité et photo",
    },
    {
        number: 2,
        title: "Audio",
        description: "Fichier sonore",
    },
    {
        number: 3,
        title: "Publication",
        description: "Vérification finale",
    },
];

function extensionOf(name: string) {
    return name.split(".").pop()?.toLowerCase() ?? "";
}

function formatSize(size: number) {
    return `${(size / (1024 * 1024)).toFixed(2)} Mo`;
}

/**
 * Détermine le véritable type MIME à partir de l'extension.
 * Évite notamment audio/x-m4a envoyé par certains appareils.
 */
function getAudioMimeType(file: File): string {
    const extension = extensionOf(file.name);

    return AUDIO_TYPES[extension] ?? "application/octet-stream";
}

/**
 * Normalise le type MIME des images.
 */
function getImageMimeType(file: File): string {
    const extension = extensionOf(file.name);

    return IMAGE_TYPES[extension] ?? "application/octet-stream";
}

/**
 * Reconstruit un fichier avec un type MIME normalisé.
 */
function normalizeFileMimeType(
    file: File,
    mimeType: string
): File {
    if (file.type === mimeType) {
        return file;
    }

    return new File(
        [file],
        file.name,
        {
            type: mimeType,
            lastModified: file.lastModified,
        }
    );
}

function getTusEndpoint() {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

    if (!supabaseUrl) {
        throw new Error("Configuration Supabase manquante.");
    }

    const parsedUrl = new URL(supabaseUrl);

    const projectMatch = parsedUrl.hostname.match(
        /^([a-z0-9-]+)\.supabase\.co$/i
    );

    if (projectMatch) {
        const projectRef = projectMatch[1];

        return `https://${projectRef}.storage.supabase.co/storage/v1/upload/resumable`;
    }

    return `${supabaseUrl.replace(/\/$/, "")}/storage/v1/upload/resumable`;
}

/**
 * Transfert direct vers Supabase Storage avec TUS.
 */
function uploadWithTus({
    file,
    path,
    accessToken,
    onProgress,
}: {
    file: File;
    path: string;
    accessToken: string;
    onProgress: (percentage: number) => void;
}) {
    return new Promise<void>((resolve, reject) => {
        try {
            const endpoint = getTusEndpoint();

            // Normalisation du MIME avant le transfert.
            const extension = extensionOf(file.name);

            const mimeType =
                AUDIO_TYPES[extension] ??
                IMAGE_TYPES[extension] ??
                "application/octet-stream";

            const normalizedFile = normalizeFileMimeType(
                file,
                mimeType
            );

            const upload = new TusUpload(normalizedFile, {
                endpoint,

                retryDelays: [
                    0,
                    3000,
                    5000,
                    10000,
                    20000,
                ],

                chunkSize: 6 * 1024 * 1024,

                uploadDataDuringCreation: true,

                removeFingerprintOnSuccess: true,

                headers: {
                    Authorization: `Bearer ${accessToken}`,
                    apikey:
                        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
                },

                metadata: {
                    bucketName: BUCKET,
                    objectName: path,

                    // Le MIME normalisé est transmis à Supabase.
                    contentType: mimeType,

                    cacheControl: "3600",
                },

                onError(error) {
                    reject(error);
                },

                onProgress(bytesUploaded, bytesTotal) {
                    const percentage = bytesTotal
                        ? Math.round((bytesUploaded / bytesTotal) * 100)
                        : 0;

                    onProgress(percentage);
                },

                onSuccess() {
                    onProgress(100);
                    resolve();
                },
            });

            // Chaque publication possède un chemin Storage unique.
            // Ne pas reprendre une ancienne session TUS : son fingerprint
            // par défaut peut correspondre au même fichier mais à un ancien chemin.
            // Cela ferait réussir le transfert vers l'ancien chemin, puis échouer
            // la vérification de la nouvelle publication.
            upload.start();

        } catch (error) {
            reject(error);
        }
    });
}

export function ZikrForm() {
    const supabase = useRef(createClient()).current;

    const [isOpen, setIsOpen] = useState(false);
    const [step, setStep] = useState(1);

    const [audioName, setAudioName] = useState("");
    const [audioSize, setAudioSize] = useState("");

    const [photoPreview, setPhotoPreview] = useState("");
    const [photoName, setPhotoName] = useState("");

    const [state, setState] = useState<MessageState>({});

    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [uploadMessage, setUploadMessage] = useState("");

    const [name, setName] = useState("");

    const formRef = useRef<HTMLFormElement>(null);
    const nameInputRef = useRef<HTMLInputElement>(null);
    const audioInputRef = useRef<HTMLInputElement>(null);

    const progress = (step / steps.length) * 100;

    useEffect(() => {
        return () => {
            if (photoPreview) {
                URL.revokeObjectURL(photoPreview);
            }
        };
    }, [photoPreview]);

    function resetForm() {
        setStep(1);
        setName("");

        setAudioName("");
        setAudioSize("");

        setPhotoName("");
        setPhotoPreview("");

        setState({});

        setUploadProgress(0);
        setUploadMessage("");

        formRef.current?.reset();
    }

    function openForm() {
        setState({});
        setStep(1);
        setIsOpen(true);
    }

    function closeForm() {
        if (isUploading) return;

        setIsOpen(false);
    }

    function nextStep() {
        if (step === 1) {
            const input = nameInputRef.current;

            if (!input?.value.trim()) {
                input?.focus();
                input?.reportValidity();
                return;
            }

            setName(input.value.trim());
        }

        if (step === 2) {
            const audio = audioInputRef.current?.files?.[0];

            if (!audio) {
                audioInputRef.current?.click();
                return;
            }

            const extension = extensionOf(audio.name);

            if (!AUDIO_TYPES[extension]) {
                setState({
                    error: "Format audio non accepté.",
                });
                return;
            }

            if (audio.size > MAX_AUDIO_SIZE) {
                setState({
                    error: "L'audio ne doit pas dépasser 100 Mo.",
                });
                return;
            }

            setState({});
        }

        setStep((current) => Math.min(current + 1, 3));
    }

    function previousStep() {
        if (isUploading) return;

        setState({});
        setStep((current) => Math.max(current - 1, 1));
    }

    function handleAudioChange(
        event: React.ChangeEvent<HTMLInputElement>
    ) {
        const file = event.target.files?.[0];

        setState({});

        if (!file) {
            setAudioName("");
            setAudioSize("");
            return;
        }

        const extension = extensionOf(file.name);

        if (!AUDIO_TYPES[extension]) {
            setState({
                error: "Format audio non accepté.",
            });

            event.target.value = "";
            return;
        }

        if (file.size > MAX_AUDIO_SIZE) {
            setState({
                error: "L'audio ne doit pas dépasser 100 Mo.",
            });

            event.target.value = "";
            return;
        }

        setAudioName(file.name);
        setAudioSize(formatSize(file.size));
    }

    function handlePhotoChange(
        event: React.ChangeEvent<HTMLInputElement>
    ) {
        const file = event.target.files?.[0];

        setState({});

        if (!file) return;

        const extension = extensionOf(file.name);

        if (!IMAGE_TYPES[extension]) {
            setState({
                error: "Format photo non accepté.",
            });

            event.target.value = "";
            return;
        }

        if (file.size > MAX_PHOTO_SIZE) {
            setState({
                error: "La photo ne doit pas dépasser 10 Mo.",
            });

            event.target.value = "";
            return;
        }

        if (photoPreview) {
            URL.revokeObjectURL(photoPreview);
        }

        setPhotoPreview(URL.createObjectURL(file));
        setPhotoName(file.name);
    }

    function removePhoto() {
        if (isUploading) return;

        if (photoPreview) {
            URL.revokeObjectURL(photoPreview);
        }

        setPhotoPreview("");
        setPhotoName("");

        const input = document.getElementById(
            "zikr-photo"
        ) as HTMLInputElement | null;

        if (input) {
            input.value = "";
        }
    }

    async function handleSubmit(
        event: React.FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (isUploading) return;

        const formData = new FormData(event.currentTarget);

        const zikrName = String(
            formData.get("name") ?? ""
        ).trim();

        const audio = formData.get("audio");
        const photo = formData.get("photo");

        if (!zikrName) {
            setState({
                error: "Le nom du récitant est obligatoire.",
            });

            setStep(1);
            return;
        }

        if (!(audio instanceof File) || audio.size === 0) {
            setState({
                error: "Veuillez sélectionner un fichier audio.",
            });

            setStep(2);
            return;
        }

        const photoFile =
            photo instanceof File && photo.size > 0
                ? photo
                : null;

        const audioExtension = extensionOf(audio.name);

        if (!AUDIO_TYPES[audioExtension]) {
            setState({
                error: "Format audio non accepté.",
            });

            setStep(2);
            return;
        }

        if (audio.size > MAX_AUDIO_SIZE) {
            setState({
                error: "L'audio ne doit pas dépasser 100 Mo.",
            });

            setStep(2);
            return;
        }

        if (photoFile) {
            const photoExtension = extensionOf(photoFile.name);

            if (!IMAGE_TYPES[photoExtension]) {
                setState({
                    error: "Format photo non accepté.",
                });

                setStep(1);
                return;
            }

            if (photoFile.size > MAX_PHOTO_SIZE) {
                setState({
                    error: "La photo ne doit pas dépasser 10 Mo.",
                });

                setStep(1);
                return;
            }
        }

        setIsUploading(true);
        setState({});
        setUploadProgress(0);
        setUploadMessage("Préparation de la publication...");

        let createdZikrId: string | null = null;

        try {
            // Vérification de la session utilisateur.
            const {
                data: { session },
                error: sessionError,
            } = await supabase.auth.getSession();

            if (sessionError || !session?.access_token) {
                throw new Error(
                    "Votre session a expiré. Reconnectez-vous."
                );
            }

            // 1. Création de la publication temporaire.
            const prepared = await prepareZikrAction({
                name: zikrName,

                audio: {
                    name: audio.name,
                    size: audio.size,
                    type: getAudioMimeType(audio),
                },

                photo: photoFile
                    ? {
                        name: photoFile.name,
                        size: photoFile.size,
                        type: getImageMimeType(photoFile),
                    }
                    : null,
            });

            if (!prepared.success) {
                throw new Error(
                    prepared.error ??
                    "Impossible de préparer la publication."
                );
            }

            createdZikrId = prepared.zikrId;

            // 2. Envoi direct de l'audio vers Supabase.
            setUploadMessage("Envoi de l'audio...");

            await uploadWithTus({
                file: audio,
                path: prepared.audioPath,
                accessToken: session.access_token,

                onProgress(percentage) {
                    setUploadProgress(percentage);
                },
            });

            // 3. Envoi de la photo si elle existe.
            if (photoFile && prepared.photoPath) {
                setUploadProgress(0);
                setUploadMessage("Envoi de la photo...");

                await uploadWithTus({
                    file: photoFile,
                    path: prepared.photoPath,
                    accessToken: session.access_token,

                    onProgress(percentage) {
                        setUploadProgress(percentage);
                    },
                });
            }

            // 4. Enregistrement des médias et publication.
            setUploadProgress(100);
            setUploadMessage("Finalisation de la publication...");

            const finalized = await finalizeZikrAction({
                zikrId: prepared.zikrId,

                audio: {
                    name: audio.name,
                    size: audio.size,
                    type: getAudioMimeType(audio),
                    path: prepared.audioPath,
                },

                photo:
                    photoFile && prepared.photoPath
                        ? {
                            name: photoFile.name,
                            size: photoFile.size,
                            type: getImageMimeType(photoFile),
                            path: prepared.photoPath,
                        }
                        : null,
            });

            if (!finalized.success) {
                throw new Error(
                    finalized.error ??
                    "La publication a échoué."
                );
            }

            setState({
                success:
                    finalized.message ??
                    "Votre Zikr a été publié avec succès.",
            });

            setIsOpen(false);
            resetForm();

        } catch (error) {
            console.error("Publication Zikr :", error);

            if (createdZikrId) {
                try {
                    await cancelZikrAction(createdZikrId);
                } catch (cleanupError) {
                    console.error(
                        "Nettoyage de la publication temporaire :",
                        cleanupError
                    );
                }
            }

            setState({
                error:
                    error instanceof Error
                        ? error.message
                        : "Une erreur est survenue pendant la publication.",
            });

        } finally {
            setIsUploading(false);
            setUploadMessage("");
        }
    }

    return (
        <section className="space-y-4">

            {/* BOUTON D'OUVERTURE */}
            <div className="relative overflow-hidden rounded-[1.8rem] border border-emerald-100 bg-white p-5 shadow-sm sm:p-6">

                <div className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-emerald-50" />

                <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">

                    <div className="flex items-center gap-4">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                            <AudioLines size={27} />
                        </div>

                        <div>
                            <h2 className="text-lg font-black text-[#064E3B]">
                                Partager un Zikr
                            </h2>

                            <p className="mt-1 text-xs leading-5 text-slate-500">
                                Ajoutez un audio à la bibliothèque communautaire.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={isOpen ? closeForm : openForm}
                        aria-expanded={isOpen}
                        disabled={isUploading}
                        className={`group relative flex shrink-0 items-center justify-center gap-3 overflow-hidden rounded-2xl px-6 py-4 text-sm font-extrabold text-white shadow-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-xl active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 ${isOpen
                            ? "bg-slate-800 hover:bg-slate-900"
                            : "bg-gradient-to-r from-emerald-700 to-emerald-500 shadow-emerald-800/20"
                            }`}
                    >
                        {isOpen ? (
                            <>
                                <X size={19} />
                                Fermer
                            </>
                        ) : (
                            <>
                                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20 transition-transform duration-300 group-hover:rotate-90">
                                    <Plus size={18} />
                                </span>

                                Ajouter un Zikr
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* MESSAGE DE SUCCÈS */}
            {state.success && !isOpen && (
                <div
                    role="status"
                    className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800"
                >
                    <CheckCircle2 size={21} className="shrink-0" />
                    {state.success}
                </div>
            )}

            {/* FORMULAIRE ANIMÉ */}
            <div
                className={`grid transition-all duration-500 ease-in-out ${isOpen
                    ? "grid-rows-[1fr] opacity-100"
                    : "grid-rows-[0fr] opacity-0"
                    }`}
            >
                <div className="overflow-hidden">

                    <div
                        className={`origin-top rounded-[1.8rem] border border-emerald-100 bg-white shadow-xl shadow-emerald-950/5 transition-all duration-500 ${isOpen
                            ? "translate-y-0 scale-100"
                            : "-translate-y-4 scale-[0.98]"
                            }`}
                    >

                        {/* EN-TÊTE */}
                        <div className="rounded-t-[1.8rem] bg-gradient-to-r from-[#064E3B] to-emerald-700 px-5 py-6 text-white sm:px-8">

                            <div className="flex items-center justify-between gap-3">

                                <div>
                                    <p className="text-[10px] font-bold uppercase tracking-[3px] text-emerald-200">
                                        Nouvelle contribution
                                    </p>

                                    <h3 className="mt-2 text-xl font-black sm:text-2xl">
                                        Ajouter un Zikr
                                    </h3>

                                    <p className="mt-1 text-xs text-emerald-100">
                                        Complétez les étapes pour publier votre audio.
                                    </p>
                                </div>

                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/10">
                                    <Music2 size={25} className="text-amber-200" />
                                </div>
                            </div>

                            {/* PROGRESSION DES ÉTAPES */}
                            <div className="mt-7">

                                <div className="mb-3 flex items-center justify-between text-xs">
                                    <span className="font-bold text-white">
                                        Étape {step} sur 3
                                    </span>

                                    <span className="font-semibold text-emerald-100">
                                        {Math.round(progress)} %
                                    </span>
                                </div>

                                <div className="h-2 overflow-hidden rounded-full bg-white/20">
                                    <div
                                        className="h-full rounded-full bg-amber-300 transition-all duration-500 ease-out"
                                        style={{ width: `${progress}%` }}
                                    />
                                </div>

                                <div className="mt-5 grid grid-cols-3 gap-2">
                                    {steps.map((item) => {
                                        const active = step === item.number;
                                        const completed = step > item.number;

                                        return (
                                            <div
                                                key={item.number}
                                                className="flex items-center gap-2"
                                            >
                                                <div
                                                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-black transition-all duration-300 ${active
                                                        ? "bg-amber-300 text-emerald-950 shadow-lg"
                                                        : completed
                                                            ? "bg-emerald-300 text-emerald-950"
                                                            : "bg-white/15 text-white/70"
                                                        }`}
                                                >
                                                    {completed ? (
                                                        <CheckCircle2 size={17} />
                                                    ) : (
                                                        item.number
                                                    )}
                                                </div>

                                                <div className="hidden min-w-0 sm:block">
                                                    <p className="text-[11px] font-bold">
                                                        {item.title}
                                                    </p>

                                                    <p className="text-[9px] text-emerald-100">
                                                        {item.description}
                                                    </p>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* FORMULAIRE */}
                        <form
                            ref={formRef}
                            onSubmit={handleSubmit}
                            className="p-5 sm:p-8"
                        >

                            {/* ÉTAPE 1 : RÉCITANT */}
                            <div
                                className={
                                    step === 1
                                        ? "animate-in fade-in slide-in-from-right-3 duration-300"
                                        : "hidden"
                                }
                            >
                                <div className="mb-6">
                                    <span className="text-[10px] font-bold uppercase tracking-[2px] text-emerald-700">
                                        Première étape
                                    </span>

                                    <h4 className="mt-2 text-xl font-black text-[#064E3B]">
                                        Qui est le récitant ?
                                    </h4>

                                    <p className="mt-1 text-sm text-slate-500">
                                        Renseignez le nom de la personne qui récite le Zikr.
                                    </p>
                                </div>

                                <div>
                                    <label
                                        htmlFor="zikr-name"
                                        className="mb-2 block text-sm font-bold text-slate-700"
                                    >
                                        Nom du récitant
                                        <span className="ml-1 text-red-500">*</span>
                                    </label>

                                    <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 transition focus-within:border-emerald-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-emerald-50">
                                        <UserRound
                                            size={20}
                                            className="shrink-0 text-emerald-700"
                                        />

                                        <input
                                            ref={nameInputRef}
                                            id="zikr-name"
                                            name="name"
                                            type="text"
                                            required
                                            maxLength={120}
                                            value={name}
                                            onChange={(event) => setName(event.target.value)}
                                            placeholder="Ex. Serigne Abdou..."
                                            disabled={isUploading}
                                            className="w-full bg-transparent py-4 text-sm font-medium text-slate-800 outline-none placeholder:font-normal placeholder:text-slate-400"
                                        />
                                    </div>
                                </div>

                                <div className="mt-6">
                                    <div className="mb-2 flex items-center justify-between">
                                        <label
                                            htmlFor="zikr-photo"
                                            className="text-sm font-bold text-slate-700"
                                        >
                                            Photo du récitant
                                        </label>

                                        <span className="text-[10px] font-semibold text-slate-400">
                                            Facultatif
                                        </span>
                                    </div>

                                    <div className="rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/40 p-5">

                                        <div className="flex flex-col items-center gap-4 sm:flex-row">

                                            {photoPreview ? (
                                                <div className="relative shrink-0">
                                                    <img
                                                        src={photoPreview}
                                                        alt="Aperçu de la photo du récitant"
                                                        className="h-20 w-20 rounded-full border-4 border-white object-cover shadow-md"
                                                    />

                                                    <button
                                                        type="button"
                                                        onClick={removePhoto}
                                                        disabled={isUploading}
                                                        className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full bg-red-600 text-white shadow-md transition hover:bg-red-700"
                                                        aria-label="Retirer la photo"
                                                    >
                                                        <X size={14} />
                                                    </button>
                                                </div>
                                            ) : (
                                                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-white text-emerald-600 shadow-sm">
                                                    <ImagePlus size={30} />
                                                </div>
                                            )}

                                            <div className="min-w-0 flex-1 text-center sm:text-left">
                                                <p className="break-all text-sm font-bold text-slate-800">
                                                    {photoName || "Ajouter une photo"}
                                                </p>

                                                <p className="mt-1 text-xs text-slate-500">
                                                    JPG, PNG, WEBP ou AVIF · Maximum 10 Mo
                                                </p>

                                                <label
                                                    htmlFor="zikr-photo"
                                                    className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-xs font-bold text-emerald-800 transition hover:border-emerald-500 hover:bg-emerald-50"
                                                >
                                                    <Upload size={15} />
                                                    {photoPreview ? "Changer la photo" : "Choisir une photo"}
                                                </label>
                                            </div>
                                        </div>

                                        <input
                                            id="zikr-photo"
                                            name="photo"
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp,image/avif"
                                            disabled={isUploading}
                                            className="hidden"
                                            onChange={handlePhotoChange}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* ÉTAPE 2 : AUDIO */}
                            <div
                                className={
                                    step === 2
                                        ? "animate-in fade-in slide-in-from-right-3 duration-300"
                                        : "hidden"
                                }
                            >
                                <div className="mb-6">
                                    <span className="text-[10px] font-bold uppercase tracking-[2px] text-emerald-700">
                                        Deuxième étape
                                    </span>

                                    <h4 className="mt-2 text-xl font-black text-[#064E3B]">
                                        Ajouter l'audio
                                    </h4>

                                    <p className="mt-1 text-sm text-slate-500">
                                        Sélectionnez l'enregistrement audio à partager.
                                    </p>
                                </div>

                                <label
                                    htmlFor="zikr-audio"
                                    className={`flex cursor-pointer flex-col items-center rounded-3xl border-2 border-dashed p-8 text-center transition duration-300 ${audioName
                                        ? "border-emerald-400 bg-emerald-50"
                                        : "border-emerald-200 bg-emerald-50/40 hover:border-emerald-500 hover:bg-emerald-50"
                                        }`}
                                >
                                    <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-white text-emerald-700 shadow-sm">
                                        {audioName ? (
                                            <FileAudio size={36} />
                                        ) : (
                                            <Music2 size={36} />
                                        )}
                                    </div>

                                    <span className="mt-5 max-w-full break-all text-sm font-extrabold text-emerald-900">
                                        {audioName || "Choisir un fichier audio"}
                                    </span>

                                    {audioSize && (
                                        <span className="mt-1 text-xs font-semibold text-emerald-700">
                                            {audioSize}
                                        </span>
                                    )}

                                    <span className="mt-2 text-xs text-slate-500">
                                        MP3, M4A, WAV, OGG, WEBM...
                                    </span>

                                    <span className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-xs font-bold text-white shadow-md transition hover:bg-emerald-800">
                                        <Upload size={16} />
                                        {audioName ? "Changer le fichier" : "Parcourir les fichiers"}
                                    </span>

                                    <span className="mt-3 text-[10px] text-slate-400">
                                        Taille maximale : 100 Mo
                                    </span>

                                    <input
                                        ref={audioInputRef}
                                        id="zikr-audio"
                                        name="audio"
                                        type="file"
                                        required
                                        disabled={isUploading}
                                        accept=".mp3,.m4a,.mp4,.wav,.ogg,.webm,.aac,.flac,.wma,.3gp"
                                        className="sr-only"
                                        onChange={handleAudioChange}
                                    />
                                </label>

                                {audioName && (
                                    <div className="mt-4 flex items-center gap-3 rounded-2xl border border-emerald-100 bg-white p-4">
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                                            <CheckCircle2 size={21} />
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <p className="text-xs font-bold text-emerald-800">
                                                Fichier sélectionné
                                            </p>

                                            <p className="truncate text-[11px] text-slate-500">
                                                {audioName}
                                            </p>
                                        </div>

                                        <button
                                            type="button"
                                            disabled={isUploading}
                                            onClick={() => {
                                                if (audioInputRef.current) {
                                                    audioInputRef.current.value = "";
                                                }

                                                setAudioName("");
                                                setAudioSize("");
                                            }}
                                            className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                                            aria-label="Retirer le fichier audio"
                                        >
                                            <X size={17} />
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* ÉTAPE 3 : VÉRIFICATION */}
                            <div
                                className={
                                    step === 3
                                        ? "animate-in fade-in slide-in-from-right-3 duration-300"
                                        : "hidden"
                                }
                            >
                                <div className="mb-6">
                                    <span className="text-[10px] font-bold uppercase tracking-[2px] text-emerald-700">
                                        Dernière étape
                                    </span>

                                    <h4 className="mt-2 text-xl font-black text-[#064E3B]">
                                        Vérifier votre publication
                                    </h4>

                                    <p className="mt-1 text-sm text-slate-500">
                                        Vérifiez les informations avant de publier.
                                    </p>
                                </div>

                                <div className="space-y-4">

                                    {/* RÉCITANT */}
                                    <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                            Récitant
                                        </p>

                                        <div className="mt-3 flex items-center gap-3">
                                            {photoPreview ? (
                                                <img
                                                    src={photoPreview}
                                                    alt=""
                                                    className="h-14 w-14 rounded-full object-cover"
                                                />
                                            ) : (
                                                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                                                    <UserRound size={25} />
                                                </div>
                                            )}

                                            <div className="min-w-0">
                                                <p className="break-words text-sm font-extrabold text-[#064E3B]">
                                                    {name || "Nom du récitant"}
                                                </p>

                                                <p className="mt-1 text-xs text-slate-500">
                                                    {photoName || "Aucune photo ajoutée"}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* AUDIO */}
                                    <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                            Fichier audio
                                        </p>

                                        <div className="mt-3 flex items-center gap-3">
                                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                                                <FileAudio size={24} />
                                            </div>

                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-bold text-slate-800">
                                                    {audioName || "Aucun audio sélectionné"}
                                                </p>

                                                <p className="mt-1 text-xs text-slate-500">
                                                    {audioSize}
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* NOTE */}
                                    <div className="flex items-start gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
                                        <ShieldCheck
                                            size={21}
                                            className="mt-0.5 shrink-0 text-emerald-700"
                                        />

                                        <p className="text-xs leading-6 text-emerald-900">
                                            Votre audio sera partagé dans l'espace Zikr
                                            de la communauté DETBN-UAM.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* ERREUR */}
                            {state.error && (
                                <p
                                    role="alert"
                                    className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700"
                                >
                                    {state.error}
                                </p>
                            )}

                            {/* PROGRESSION DU TRANSFERT */}
                            {isUploading && (
                                <div
                                    className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5"
                                    role="status"
                                    aria-live="polite"
                                >
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-3">
                                            <LoaderCircle
                                                size={20}
                                                className="shrink-0 animate-spin text-emerald-700"
                                            />

                                            <p className="text-sm font-bold text-emerald-900">
                                                {uploadMessage}
                                            </p>
                                        </div>

                                        <span className="text-sm font-black text-emerald-800">
                                            {uploadProgress} %
                                        </span>
                                    </div>

                                    <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-emerald-200">
                                        <div
                                            className="h-full rounded-full bg-gradient-to-r from-emerald-700 to-emerald-500 transition-all duration-300"
                                            style={{
                                                width: `${uploadProgress}%`,
                                            }}
                                        />
                                    </div>

                                    <p className="mt-3 text-[11px] leading-5 text-emerald-800">
                                        Veuillez garder cette page ouverte pendant le transfert.
                                    </p>
                                </div>
                            )}

                            {/* NAVIGATION */}
                            <div className="mt-8 flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">

                                {step > 1 ? (
                                    <button
                                        type="button"
                                        onClick={previousStep}
                                        disabled={isUploading}
                                        className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-bold text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-50"
                                    >
                                        <ChevronLeft size={18} />
                                        Précédent
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={closeForm}
                                        disabled={isUploading}
                                        className="rounded-xl px-5 py-3.5 text-sm font-bold text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                                    >
                                        Annuler
                                    </button>
                                )}

                                {step < 3 ? (
                                    <button
                                        type="button"
                                        onClick={nextStep}
                                        disabled={isUploading}
                                        className="flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-7 py-3.5 text-sm font-extrabold text-white shadow-md transition hover:bg-emerald-800 hover:shadow-lg disabled:opacity-50"
                                    >
                                        Continuer
                                        <ChevronRight size={18} />
                                    </button>
                                ) : (
                                    <div className="w-full sm:w-auto sm:min-w-64">
                                        <button
                                            type="submit"
                                            disabled={isUploading}
                                            className="group flex w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-emerald-700 to-emerald-600 px-5 py-4 text-sm font-extrabold text-white shadow-lg shadow-emerald-900/10 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-emerald-900/15 disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                            {isUploading ? (
                                                <>
                                                    <LoaderCircle
                                                        size={19}
                                                        className="animate-spin"
                                                    />
                                                    Transfert en cours...
                                                </>
                                            ) : (
                                                <>
                                                    <AudioLines size={19} />
                                                    Publier le Zikr
                                                    <Sparkles
                                                        size={16}
                                                        className="transition group-hover:rotate-12"
                                                    />
                                                </>
                                            )}
                                        </button>
                                    </div>
                                )}
                            </div>

                        </form>
                    </div>
                </div>
            </div>
        </section>
    );
}