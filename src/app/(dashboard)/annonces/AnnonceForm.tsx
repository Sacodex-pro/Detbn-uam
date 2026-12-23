"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as tus from "tus-js-client";
import {
    AlertCircle,
    CheckCircle2,
    Loader2,
    Send,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import ImagePreview from "./ImagePreview";
import { publierAnnonceAction } from "./actions";

const BUCKET_NAME = "annonces";
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
];

const champ =
    "w-full rounded-xl border border-[#DCE8E1] bg-white px-4 py-3.5 text-sm text-[#183B2D] outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100";

const etiquette =
    "mb-3 block text-lg font-extrabold text-[#064E3B]";

const bouton =
    "inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#047857] px-6 py-3 text-sm font-bold text-white hover:bg-[#064E3B] disabled:cursor-not-allowed disabled:opacity-50";

const retour = "cursor-pointer py-3 text-sm font-bold text-[#064E3B]";

type UploadResult = {
    imagePath: string | null;
    imageType: string | null;
    imageSize: number;
};

export default function AnnonceForm() {
    const router = useRouter();

    const formRef = useRef<HTMLFormElement>(null);

    const [file, setFile] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);
    const [progress, setProgress] = useState(0);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    function resetForm() {
        formRef.current?.reset();
        setFile(null);
        setProgress(0);
        setMessage("");
        setError("");
    }

    async function uploadImage(
        selectedFile: File
    ): Promise<UploadResult> {
        const supabase = createClient();

        const {
            data: { session },
            error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError || !session?.access_token) {
            throw new Error("session");
        }

        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

        const supabaseKey =
            process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

        if (!supabaseUrl || !supabaseKey) {
            throw new Error("configuration");
        }

        const extension =
            selectedFile.type === "image/jpeg"
                ? "jpg"
                : selectedFile.type === "image/png"
                    ? "png"
                    : "webp";

        const imagePath =
            `${session.user.id}/${crypto.randomUUID()}.${extension}`;

        const endpoint =
            `${supabaseUrl.replace(/\/$/, "")}/storage/v1/upload/resumable`;

        setMessage("Envoi de votre photo vers Supabase...");

        await new Promise<void>((resolve, reject) => {
            const upload = new tus.Upload(selectedFile, {
                endpoint,
                retryDelays: [0, 1000, 3000, 5000, 10000],

                headers: {
                    apikey: supabaseKey,
                    Authorization: `Bearer ${session.access_token}`,
                },

                metadata: {
                    bucketName: BUCKET_NAME,
                    objectName: imagePath,
                    contentType: selectedFile.type,
                    cacheControl: "3600",
                },

                chunkSize: 6 * 1024 * 1024,

                onError(error) {
                    console.error("Erreur TUS :", error);
                    reject(error);
                },

                onProgress(bytesUploaded, bytesTotal) {
                    const percentage = Math.min(
                        100,
                        Math.round((bytesUploaded / bytesTotal) * 100)
                    );

                    setProgress(percentage);
                },

                onSuccess() {
                    setProgress(100);
                    resolve();
                },
            });

            upload.start();
        });

        return {
            imagePath,
            imageType: selectedFile.type,
            imageSize: selectedFile.size,
        };
    }

    async function handleSubmit(
        event: React.FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (loading) return;

        const form = event.currentTarget;

        if (!form.reportValidity()) return;

        const formData = new FormData(form);

        const title = String(formData.get("title") ?? "").trim();

        const description = String(
            formData.get("description") ?? ""
        ).trim();

        const goudiAlJumaa =
            formData.get("goudi_al_jumaa") === "on";

        if (title.length < 3 || title.length > 150) {
            setError("Veuillez saisir un titre entre 3 et 150 caractères.");
            return;
        }

        if (description.length < 5 || description.length > 10000) {
            setError(
                "Votre description doit contenir entre 5 et 10 000 caractères."
            );
            return;
        }

        if (
            file &&
            (!ALLOWED_TYPES.includes(file.type) ||
                file.size > MAX_IMAGE_SIZE)
        ) {
            setError("Image invalide. Formats JPG, PNG et WEBP acceptés, 5 Mo maximum.");
            return;
        }

        setLoading(true);
        setProgress(0);
        setError("");
        setMessage("Préparation de la publication...");

        let uploadedImage: UploadResult = {
            imagePath: null,
            imageType: null,
            imageSize: 0,
        };

        try {
            if (file) {
                uploadedImage = await uploadImage(file);
            }

            setMessage("Finalisation de votre annonce...");

            const result = await publierAnnonceAction({
                title,
                description,
                goudiAlJumaa,
                ...uploadedImage,
            });

            if (!result.success) {
                const errors: Record<string, string> = {
                    session: "Votre session a expiré. Reconnectez-vous.",
                    permission: "Votre compte ne dispose pas des autorisations nécessaires.",
                    titre: "Le titre est invalide.",
                    description: "La description est invalide.",
                    image: "La photo n'a pas pu être vérifiée dans le stockage.",
                    publication: "La publication a échoué. Réessayez.",
                };

                throw new Error(
                    errors[result.error ?? "publication"] ??
                    "Une erreur est survenue."
                );
            }

            setMessage("Annonce publiée avec succès !");
            setProgress(100);

            formRef.current?.reset();
            setFile(null);

            const popover = document.getElementById("fenetre");

            if (popover instanceof HTMLElement && "hidePopover" in popover) {
                popover.hidePopover();
            }

            router.replace("/annonces?publie=1");
            router.refresh();
        } catch (err) {
            console.error("Erreur publication annonce :", err);

            const message =
                err instanceof Error
                    ? err.message
                    : "Une erreur est survenue pendant la publication.";

            setError(message);
            setMessage("");
        } finally {
            setLoading(false);
        }
    }

    return (
        <form
            ref={formRef}
            onSubmit={handleSubmit}
            className="space-y-6"
        >
            <div className="flex gap-3">
                {[1, 2, 3].map((n) => (
                    <input
                        key={n}
                        id={`e${n}`}
                        type="radio"
                        name="etape"
                        defaultChecked={n === 1}
                        aria-label={`Étape ${n} sur 3`}
                        disabled={loading}
                        className="h-2 flex-1 cursor-pointer appearance-none rounded-full bg-emerald-100 checked:bg-amber-500"
                    />
                ))}
            </div>

            <div className="etape e1 mt-6">
                <label htmlFor="title" className={etiquette}>
                    Quel est le nom de votre affiche ?
                </label>

                <input
                    id="title"
                    name="title"
                    required
                    minLength={3}
                    maxLength={150}
                    disabled={loading}
                    placeholder="Nom de l’annonce"
                    className={champ}
                />

                <div className="mt-5 text-right">
                    <label
                        htmlFor="e2"
                        className={`apres-titre ${bouton}`}
                    >
                        Suivant
                    </label>
                </div>
            </div>

            <div className="etape e2 mt-6">
                <label htmlFor="description" className={etiquette}>
                    Décrivez votre annonce
                </label>

                <textarea
                    id="description"
                    name="description"
                    required
                    minLength={5}
                    maxLength={10000}
                    rows={6}
                    disabled={loading}
                    placeholder="Date, lieu, informations utiles…"
                    className={champ}
                />

                <label className="mt-3 flex items-center gap-3 rounded-xl bg-amber-50 p-4 text-sm font-semibold text-amber-950">
                    <input
                        type="checkbox"
                        name="goudi_al_jumaa"
                        disabled={loading}
                        className="h-5 w-5 accent-amber-600"
                    />
                    Un Goudi al Jumaa est prévu
                </label>

                <div className="mt-5 flex justify-between">
                    <label htmlFor="e1" className={retour}>
                        Retour
                    </label>

                    <label
                        htmlFor="e3"
                        className={`apres-description ${bouton}`}
                    >
                        Suivant
                    </label>
                </div>
            </div>

            <div className="etape e3 mt-6">
                <p className={etiquette}>
                    Ajoutez une photo (facultatif)
                </p>

                <ImagePreview
                    file={file}
                    onFileChange={setFile}
                    disabled={loading}
                />

                {error && (
                    <div
                        role="alert"
                        className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
                    >
                        <AlertCircle size={18} className="mt-0.5 shrink-0" />
                        {error}
                    </div>
                )}

                {loading && (
                    <div className="mt-5 space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                        <div className="flex items-center justify-between gap-3">
                            <span className="flex items-center gap-2 text-sm font-bold text-[#064E3B]">
                                <Loader2 size={17} className="animate-spin" />
                                {message}
                            </span>

                            {file && (
                                <span className="text-lg font-black text-emerald-700">
                                    {progress}%
                                </span>
                            )}
                        </div>

                        {file && (
                            <>
                                <div
                                    className="h-3 overflow-hidden rounded-full bg-emerald-100"
                                    role="progressbar"
                                    aria-valuenow={progress}
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                >
                                    <div
                                        className="h-full rounded-full bg-emerald-600 transition-all duration-200"
                                        style={{ width: `${progress}%` }}
                                    />
                                </div>

                                <p className="text-xs text-emerald-800">
                                    {progress < 100
                                        ? "Transfert de la photo en cours..."
                                        : "Photo transférée. Finalisation de la publication..."}
                                </p>
                            </>
                        )}
                    </div>
                )}

                <div className="mt-5 flex justify-between">
                    <label
                        htmlFor="e2"
                        className={`${retour} ${loading ? "pointer-events-none opacity-40" : ""}`}
                    >
                        Retour
                    </label>

                    <button
                        type="submit"
                        disabled={loading}
                        className={bouton}
                    >
                        {loading ? (
                            <>
                                <Loader2 size={17} className="animate-spin" />
                                Publication...
                            </>
                        ) : (
                            <>
                                <Send size={16} />
                                Publier l’annonce
                            </>
                        )}
                    </button>
                </div>
            </div>
        </form>
    );
}