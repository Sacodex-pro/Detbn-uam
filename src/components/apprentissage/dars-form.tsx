"use client";

import { useActionState, useEffect, useRef, useState } from "react";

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
} from "lucide-react";

import { createDarsAction } from "@/app/(dashboard)/apprentissage/actions";

type FormState = {
    error?: string;
    success?: string;
};

const initialState: FormState = {
    error: "",
    success: "",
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

function getFileIcon(file: File) {
    if (file.type.startsWith("image/")) {
        return FileImage;
    }

    if (
        file.type.startsWith("audio/") ||
        file.type === "application/ogg"
    ) {
        return FileAudio;
    }

    if (file.type === "application/pdf") {
        return FileText;
    }

    return File;
}

function getFileColor(file: File) {
    if (file.type.startsWith("image/")) {
        return "bg-blue-50 text-blue-600";
    }

    if (
        file.type.startsWith("audio/") ||
        file.type === "application/ogg"
    ) {
        return "bg-purple-50 text-purple-600";
    }

    return "bg-emerald-50 text-emerald-700";
}

export function DarsForm() {
    const [state, action, pending] = useActionState(
        createDarsAction,
        initialState
    );

    const formRef = useRef<HTMLFormElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
    const [fileError, setFileError] = useState("");

    // Synchronise les fichiers sélectionnés avec le véritable input.
    const synchronizeFiles = (files: File[]) => {
        const dataTransfer = new DataTransfer();

        files.forEach((file) => {
            dataTransfer.items.add(file);
        });

        if (fileInputRef.current) {
            fileInputRef.current.files = dataTransfer.files;
        }
    };

    // Sélection de plusieurs fichiers.
    const handleFiles = (
        event: React.ChangeEvent<HTMLInputElement>
    ) => {
        const incomingFiles = Array.from(
            event.currentTarget.files ?? []
        );

        if (!incomingFiles.length) return;

        const currentFiles = [...selectedFiles];
        const MAX_SIZE = 100 * 1024 * 1024;

        const validFiles: File[] = [];
        const errors: string[] = [];

        for (const file of incomingFiles) {
            if (file.size > MAX_SIZE) {
                errors.push(`${file.name} dépasse 100 Mo.`);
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

        synchronizeFiles(updatedFiles);
    };

    // Suppression d'un fichier avant publication.
    const removeFile = (index: number) => {
        const updatedFiles = selectedFiles.filter(
            (_, fileIndex) => fileIndex !== index
        );

        setSelectedFiles(updatedFiles);
        synchronizeFiles(updatedFiles);
        setFileError("");
    };

    // Réinitialisation après publication réussie.
    useEffect(() => {
        if (!state.success) return;

        formRef.current?.reset();

        setSelectedFiles([]);
        setFileError("");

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
    }, [state.success]);

    return (
        <>
            <style>{STYLES}</style>

            <form
                ref={formRef}
                action={action}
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

                    {/* ZONE DE SÉLECTION */}

                    <div className="rounded-2xl border border-dashed border-[#C9DCD0] bg-[#F8FBF9] p-5">
                        <label
                            htmlFor="dars-media"
                            className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-[#DCE7E1] bg-white p-6 text-center transition hover:border-[#059669] hover:bg-emerald-50"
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
                                name="media"
                                multiple
                                accept="image/*,audio/*,application/pdf"
                                onChange={handleFiles}
                                className="sr-only"
                            />
                        </label>

                        <p className="mt-4 text-center text-xs font-semibold text-[#64748B]">
                            Taille maximale : 100 Mo par fichier.
                        </p>

                        {/* CATÉGORIES */}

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

                    {/* ERREUR DE TAILLE */}

                    {fileError && (
                        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                            {fileError}
                        </div>
                    )}

                    {/* LISTE DES FICHIERS */}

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
                                                aria-label={`Retirer ${file.name}`}
                                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-red-500 transition hover:bg-red-50"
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

                    {/* MESSAGE ACTION */}

                    {state.error && (
                        <div
                            role="alert"
                            className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                        >
                            {state.error}
                        </div>
                    )}

                    {state.success && (
                        <div
                            role="status"
                            className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-700"
                        >
                            <CheckCircle2 size={19} />
                            {state.success}
                        </div>
                    )}

                    {/* BOUTONS */}

                    <div className="mt-6 flex items-center justify-between gap-3">
                        <label
                            htmlFor="dars-e2"
                            className={retour}
                        >
                            <ChevronLeft size={17} />
                            Retour
                        </label>

                        <button
                            type="submit"
                            disabled={pending}
                            className={`${bouton} disabled:cursor-not-allowed disabled:opacity-50`}
                        >
                            <Send size={16} />

                            {pending
                                ? "Publication..."
                                : "Publier le Dars"}
                        </button>
                    </div>
                </div>
            </form>
        </>
    );
}