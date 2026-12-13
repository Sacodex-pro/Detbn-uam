"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
    ArrowLeft,
    ArrowRight,
    ArrowUpRight,
    Megaphone,
} from "lucide-react";

type Announcement = {
    id: string;
    title: string;
    description: string;
    imageUrl: string | null;
    goudi_al_jumaa: boolean;
    created_at: string;
};

type Props = {
    announcements: Announcement[];
};

export default function AnnouncementSlideshow({
    announcements,
}: Props) {
    const [currentIndex, setCurrentIndex] = useState(0);

    useEffect(() => {
        if (announcements.length <= 1) return;

        const interval = window.setInterval(() => {
            setCurrentIndex((current) => (current + 1) % announcements.length);
        }, 60_000);

        return () => window.clearInterval(interval);
    }, [announcements.length]);

    const previous = () => {
        setCurrentIndex((current) =>
            current === 0 ? announcements.length - 1 : current - 1,
        );
    };

    const next = () => {
        setCurrentIndex((current) =>
            (current + 1) % announcements.length,
        );
    };

    const announcement = announcements[currentIndex];

    if (!announcement) {
        return (
            <div className="flex flex-col items-center rounded-xl border border-dashed border-[#DCE7E1] bg-[#FAFCFA] px-4 py-8 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
                    <Megaphone size={22} />
                </div>

                <p className="mt-4 text-sm font-bold text-[#34443D]">
                    Aucune annonce pour le moment
                </p>

                <p className="mt-1 max-w-xs text-xs leading-6 text-[#94A3A0]">
                    Les nouvelles communications de la Daïra apparaîtront ici.
                </p>
            </div>
        );
    }

    const formattedDate = new Intl.DateTimeFormat("fr-FR", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Africa/Dakar",
    }).format(new Date(announcement.created_at));

    return (
        <div>
            <div
                key={announcement.id}
                className="overflow-hidden rounded-2xl border border-[#EEF2EF] bg-white animate-in fade-in slide-in-from-right-3 duration-500"
            >
                {announcement.imageUrl && (
                    <div className="h-48 overflow-hidden bg-[#F7F9F7] sm:h-56">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={announcement.imageUrl}
                            alt={announcement.title}
                            className="h-full w-full object-cover"
                        />
                    </div>
                )}

                <div className="p-5">
                    <div className="flex flex-wrap items-center gap-2">
                        {announcement.goudi_al_jumaa && (
                            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                                Goudi al Jumaa
                            </span>
                        )}

                        <span className="text-[10px] font-medium text-[#94A3A0]">
                            {formattedDate}
                        </span>
                    </div>

                    <h4 className="mt-3 text-base font-extrabold text-[#17211D] sm:text-lg">
                        {announcement.title}
                    </h4>

                    <p className="mt-2 whitespace-pre-line text-sm leading-7 text-[#64748B]">
                        {announcement.description}
                    </p>
                </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-[#64748B]">
                    Annonce {currentIndex + 1} sur {announcements.length}
                </span>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={previous}
                        aria-label="Annonce précédente"
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5EBE7] text-[#047857] transition hover:bg-emerald-50"
                    >
                        <ArrowLeft size={16} />
                    </button>

                    <button
                        type="button"
                        onClick={next}
                        aria-label="Annonce suivante"
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-[#064E3B] text-white transition hover:bg-emerald-800"
                    >
                        <ArrowRight size={16} />
                    </button>
                </div>
            </div>

            <div className="mt-3 flex justify-center gap-1.5">
                {announcements.map((item, index) => (
                    <button
                        key={item.id}
                        type="button"
                        onClick={() => setCurrentIndex(index)}
                        aria-label={`Afficher l'annonce ${index + 1}`}
                        className={`h-1.5 rounded-full transition-all duration-300 ${index === currentIndex
                                ? "w-7 bg-[#047857]"
                                : "w-2 bg-[#DCE7E1] hover:bg-[#94A3A0]"
                            }`}
                    />
                ))}
            </div>

            <Link
                href="/annonces"
                className="mt-5 inline-flex items-center gap-2 text-xs font-bold text-[#047857] transition hover:gap-3"
            >
                Consulter toutes les annonces
                <ArrowUpRight size={14} />
            </Link>
        </div>
    );
}