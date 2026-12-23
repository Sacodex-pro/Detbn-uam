"use client";

import { useEffect, useState } from "react";
import { ImagePlus, X, Image as ImageIcon } from "lucide-react";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
];

type Props = {
    file: File | null;
    onFileChange: (file: File | null) => void;
    disabled?: boolean;
};

export default function ImagePreview({
    file,
    onFileChange,
    disabled = false,
}: Props) {
    const [preview, setPreview] = useState<string | null>(null);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!file) {
            setPreview(null);
            return;
        }

        const objectUrl = URL.createObjectURL(file);

        setPreview(objectUrl);

        return () => URL.revokeObjectURL(objectUrl);
    }, [file]);

    function handleChange(
        event: React.ChangeEvent<HTMLInputElement>
    ) {
        const selectedFile = event.target.files?.[0];

        setError("");

        if (!selectedFile) return;

        if (!ALLOWED_TYPES.includes(selectedFile.type)) {
            setError("Format non accepté. Choisissez JPG, PNG ou WEBP.");
            event.target.value = "";
            onFileChange(null);
            return;
        }

        if (selectedFile.size > MAX_IMAGE_SIZE) {
            setError("L'image ne doit pas dépasser 5 Mo.");
            event.target.value = "";
            onFileChange(null);
            return;
        }

        onFileChange(selectedFile);
    }

    function removeImage() {
        onFileChange(null);
        setPreview(null);
        setError("");

        const input = document.getElementById(
            "image"
        ) as HTMLInputElement | null;

        if (input) {
            input.value = "";
        }
    }

    return (
        <div className="space-y-3">
            <label
                htmlFor="image"
                className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#CFE3D7] bg-[#F8FCF9] px-5 py-8 text-center transition ${disabled
                        ? "cursor-not-allowed opacity-60"
                        : "cursor-pointer hover:border-[#059669] hover:bg-emerald-50"
                    }`}
            >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-[#059669] shadow-sm">
                    <ImagePlus size={23} />
                </div>

                <span className="mt-3 text-sm font-semibold text-[#064E3B]">
                    {file ? "Changer la photo" : "Choisir une image"}
                </span>

                <span className="mt-1 text-xs text-[#64748B]">
                    JPG, PNG ou WEBP — 5 Mo maximum
                </span>

                <input
                    id="image"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleChange}
                    disabled={disabled}
                    className="sr-only"
                />
            </label>

            {error && (
                <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                    {error}
                </p>
            )}

            {preview && file && (
                <div className="overflow-hidden rounded-2xl border border-[#DCEFE5] bg-white">
                    <div className="flex items-center justify-between border-b border-[#E5EBE7] p-3">
                        <div className="flex min-w-0 items-center gap-2">
                            <ImageIcon
                                size={18}
                                className="shrink-0 text-emerald-600"
                            />

                            <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-[#064E3B]">
                                    {file.name}
                                </p>

                                <p className="text-xs text-[#64748B]">
                                    {(file.size / (1024 * 1024)).toFixed(2)} Mo
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={removeImage}
                            disabled={disabled}
                            className="ml-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600 transition hover:bg-red-100 disabled:opacity-40"
                            aria-label="Supprimer la photo"
                        >
                            <X size={18} />
                        </button>
                    </div>

                    <div className="bg-[#F3F7F4] p-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={preview}
                            alt="Aperçu de la photo sélectionnée"
                            className="max-h-[350px] w-full rounded-xl object-contain"
                        />
                    </div>

                    <p className="px-3 pb-3 text-xs font-medium text-emerald-700">
                        Photo prête à être publiée.
                    </p>
                </div>
            )}
        </div>
    );
}