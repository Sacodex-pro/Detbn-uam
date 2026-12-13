"use client";

import {
    useActionState,
    useEffect,
    useRef,
    useState,
} from "react";

import { useFormStatus } from "react-dom";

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

import {
    createZikrAction,
    type ZikrActionState,
} from "@/app/(dashboard)/zikr/actions";

const initialState: ZikrActionState = {};

function SubmitButton() {
    const { pending } = useFormStatus();

    return (
        <button
            type="submit"
            disabled={pending}
            className="group flex w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-emerald-700 to-emerald-600 px-5 py-4 text-sm font-extrabold text-white shadow-lg shadow-emerald-900/10 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-emerald-900/15 disabled:cursor-not-allowed disabled:opacity-60"
        >
            {pending ? (
                <>
                    <LoaderCircle size={19} className="animate-spin" />
                    Publication en cours...
                </>
            ) : (
                <>
                    <AudioLines size={19} />
                    Publier le Zikr
                    <Sparkles size={16} className="transition group-hover:rotate-12" />
                </>
            )}
        </button>
    );
}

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

export function ZikrForm() {
    const [state, formAction] = useActionState(
        createZikrAction,
        initialState
    );

    const [isOpen, setIsOpen] = useState(false);
    const [step, setStep] = useState(1);

    const [audioName, setAudioName] = useState("");
    const [audioSize, setAudioSize] = useState("");

    const [photoPreview, setPhotoPreview] = useState("");
    const [photoName, setPhotoName] = useState("");

    const formRef = useRef<HTMLFormElement>(null);
    const nameInputRef = useRef<HTMLInputElement>(null);
    const audioInputRef = useRef<HTMLInputElement>(null);

    const progress = (step / steps.length) * 100;

    useEffect(() => {
        if (state.success) {
            setIsOpen(false);
            setStep(1);
            setAudioName("");
            setAudioSize("");
            setPhotoName("");
            setPhotoPreview("");
        }
    }, [state.success]);

    useEffect(() => {
        return () => {
            if (photoPreview) {
                URL.revokeObjectURL(photoPreview);
            }
        };
    }, [photoPreview]);

    function openForm() {
        setStep(1);
        setIsOpen(true);
    }

    function closeForm() {
        setIsOpen(false);
    }

    function nextStep() {
        if (step === 1) {
            const name = nameInputRef.current;

            if (!name?.value.trim()) {
                name?.focus();
                name?.reportValidity();
                return;
            }
        }

        if (step === 2) {
            const audio = audioInputRef.current;

            if (!audio?.files?.length) {
                audio?.click();
                return;
            }
        }

        setStep((current) => Math.min(current + 1, 3));
    }

    function previousStep() {
        setStep((current) => Math.max(current - 1, 1));
    }

    function handleAudioChange(
        event: React.ChangeEvent<HTMLInputElement>
    ) {
        const file = event.target.files?.[0];

        if (file) {
            setAudioName(file.name);
            setAudioSize(
                `${(file.size / (1024 * 1024)).toFixed(2)} Mo`
            );
        } else {
            setAudioName("");
            setAudioSize("");
        }
    }

    function handlePhotoChange(
        event: React.ChangeEvent<HTMLInputElement>
    ) {
        const file = event.target.files?.[0];

        if (!file) return;

        if (photoPreview) {
            URL.revokeObjectURL(photoPreview);
        }

        setPhotoPreview(URL.createObjectURL(file));
        setPhotoName(file.name);
    }

    function removePhoto() {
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
                        className={`group relative flex shrink-0 items-center justify-center gap-3 overflow-hidden rounded-2xl px-6 py-4 text-sm font-extrabold text-white shadow-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-xl active:scale-95 ${isOpen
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

                        {/* EN-TÊTE DU FORMULAIRE */}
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

                            {/* PROGRESSION */}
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
                            action={formAction}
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
                                            placeholder="Ex. Serigne Abdou..."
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
                                                    {nameInputRef.current?.value || "Nom du récitant"}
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

                            {/* SUCCÈS */}
                            {state.success && (
                                <div
                                    role="status"
                                    className="mt-6 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800"
                                >
                                    <CheckCircle2 size={20} />
                                    {state.success}
                                </div>
                            )}

                            {/* NAVIGATION */}
                            <div className="mt-8 flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">

                                {step > 1 ? (
                                    <button
                                        type="button"
                                        onClick={previousStep}
                                        className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-bold text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
                                    >
                                        <ChevronLeft size={18} />
                                        Précédent
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={closeForm}
                                        className="rounded-xl px-5 py-3.5 text-sm font-bold text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                                    >
                                        Annuler
                                    </button>
                                )}

                                {step < 3 ? (
                                    <button
                                        type="button"
                                        onClick={nextStep}
                                        className="flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-7 py-3.5 text-sm font-extrabold text-white shadow-md transition hover:bg-emerald-800 hover:shadow-lg"
                                    >
                                        Continuer
                                        <ChevronRight size={18} />
                                    </button>
                                ) : (
                                    <div className="w-full sm:w-auto sm:min-w-64">
                                        <SubmitButton />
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