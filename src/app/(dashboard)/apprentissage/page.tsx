
import type { Metadata } from "next";
import { Fragment, Suspense } from "react";
import Link from "next/link";

import {
    BookOpen,
    ChevronRight,
    FileText,
    Headphones,
    ImageIcon,
    Megaphone,
    Music,
    ShieldCheck,
} from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { DarsForm } from "@/components/apprentissage/dars-form";
import { DeleteDarsButton } from "@/components/apprentissage/delete-dars-button";

export const metadata: Metadata = {
    title: "Apprentissage | DETBN-UAM",
    description:
        "Découvrez et partagez les enseignements de la communauté DETBN-UAM.",
};

type DarsMedia = {
    id: string;
    media_type: string;
    file_name: string;
    file_url: string;
    file_path: string;
    file_size: number;
};

type Dars = {
    id: string;
    slug: string;
    title: string;
    description: string | null;
    author_id: string;
    published_at: string | null;
    created_at: string;
    dars_media: DarsMedia[] | null;
};

const STYLES = `
    @keyframes monte {
        from {
            opacity: 0;
            transform: translateY(28px);
        }
    }

    @keyframes glisse {
        from {
            opacity: 0;
            transform: translateX(40px);
        }
    }

    @keyframes halo {
        from {
            box-shadow: 0 0 0 0 rgba(245,158,11,.7);
        }
        to {
            box-shadow: 0 0 0 18px rgba(245,158,11,0);
        }
    }

    .monte {
        animation: monte .7s ease-out both;
    }

    .halo {
        animation: halo 1.8s ease-out infinite;
    }

    #fenetre-dars:popover-open {
        animation: monte .35s ease-out;
    }

    @media (prefers-reduced-motion: reduce) {
        .monte,
        .halo,
        #fenetre-dars {
            animation: none !important;
        }
    }
`;

function Guirlande() {
    const couleurs = ["#F59E0B", "#E11D48", "#059669", "#0284C7"];

    return (
        <svg
            viewBox="0 0 600 60"
            className="w-full"
            aria-hidden="true"
        >
            <path
                d="M0 10q100 40 200 0q100 40 200 0q100 40 200 0"
                fill="none"
                stroke="#065F46"
                strokeWidth="2"
            />

            {Array.from({ length: 12 }, (_, i) => {
                const t = [0.18, 0.39, 0.61, 0.82][i % 4];
                const x = Math.floor(i / 4) * 200 + 200 * t;
                const y = 10 + 80 * t * (1 - t);
                const couleur = couleurs[i % 4];

                return (
                    <g
                        key={i}
                        fill={couleur}
                        style={{
                            color: couleur,
                            animation: "clignote 1.6s ease-in-out infinite",
                            animationDelay: `${(i % 4) * 0.4}s`,
                        }}
                    >
                        <rect
                            x={x - 3}
                            y={y - 1}
                            width="6"
                            height="6"
                            fill="#065F46"
                        />

                        <ellipse
                            cx={x}
                            cy={y + 13}
                            rx="6"
                            ry="9"
                        />
                    </g>
                );
            })}
        </svg>
    );
}

/**
 * Chargement dynamique des données Supabase.
 * Ce composant est placé dans Suspense pour respecter
 * les exigences de Next.js avec cacheComponents.
 */
async function ApprentissageContent() {
    const supabase = await createClient();

    // 1. Vérification de la session
    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
        return null;
    }

    // 2. Récupération du statut et du rôle
    const [{ data: member }, { data: role }] = await Promise.all([
        supabase
            .from("member_directory")
            .select("membership_kind")
            .eq("id", user.id)
            .maybeSingle(),

        supabase
            .from("user_roles")
            .select("role")
            .eq("user_id", user.id)
            .eq("role", "admin")
            .maybeSingle(),
    ]);

    const isAdmin = role?.role === "admin";

    const canPublish =
        member?.membership_kind === "membre" ||
        member?.membership_kind === "ancien" ||
        isAdmin;

    // 3. Récupération des Dars
    const { data, error } = await supabase
        .from("dars")
        .select(`
            id,
            slug,
            title,
            description,
            author_id,
            published_at,
            created_at,
            dars_media (
                id,
                media_type,
                file_name,
                file_url,
                file_path,
                file_size
            )
        `)
        .eq("is_published", true)
        .order("published_at", { ascending: false });

    if (error) {
        console.error("Erreur chargement des Dars :", error);
    }

    const darsList = (data ?? []) as unknown as Dars[];

    return (
        <div className="mx-auto max-w-5xl space-y-9">
            <style>{STYLES}</style>

            {/* EN-TÊTE */}

            <header className="monte rounded-3xl bg-gradient-to-br from-[#064E3B] to-[#059669] px-6 py-10 text-center text-white shadow-lg">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-white/20 bg-white/10">
                    <BookOpen size={34} className="text-[#FDE68A]" />
                </div>

                <h1 className="mt-5 text-3xl font-black sm:text-4xl">
                    Espace Apprentissage
                </h1>

                <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-emerald-50">
                    Retrouvez les Dars et les enseignements partagés par les
                    membres de la communauté DETBN-UAM.
                </p>

                <div className="mt-5 flex flex-wrap justify-center gap-4 text-xs font-semibold text-emerald-50">
                    <span className="inline-flex items-center gap-2">
                        <BookOpen size={16} />
                        Enseignements
                    </span>

                    <span className="inline-flex items-center gap-2">
                        <Headphones size={16} />
                        Audios
                    </span>

                    <span className="inline-flex items-center gap-2">
                        <FileText size={16} />
                        Documents PDF
                    </span>
                </div>

                <p className="mt-5 text-sm font-bold">
                    {darsList.length} Dars publié
                    {darsList.length > 1 ? "s" : ""}
                </p>
            </header>

            {/* PUBLICATION */}

            {canPublish && (
                <div className="text-center">
                    <button
                        type="button"
                        popoverTarget="fenetre-dars"
                        className="halo inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#047857] px-8 py-4 text-base font-bold text-white transition hover:bg-[#064E3B]"
                    >
                        <Megaphone size={20} />
                        Publier un Dars
                    </button>

                    <div
                        id="fenetre-dars"
                        popover="auto"
                        className="m-auto max-h-[90dvh] w-[min(92vw,34rem)] overflow-y-auto overflow-x-hidden rounded-3xl border-0 bg-white p-6 text-left text-[#183B2D] shadow-2xl backdrop:bg-emerald-950/60 sm:p-8"
                    >
                        <button
                            type="button"
                            popoverTarget="fenetre-dars"
                            popoverTargetAction="hide"
                            aria-label="Fermer"
                            className="mb-4 ml-auto block cursor-pointer text-[#064E3B]"
                        >
                            <span className="text-2xl">×</span>
                        </button>

                        <div className="mb-6">
                            <h2 className="text-2xl font-extrabold text-[#064E3B]">
                                Publier un Dars
                            </h2>

                            <p className="mt-2 text-sm leading-6 text-[#64748B]">
                                Partagez un enseignement avec la communauté.
                            </p>
                        </div>

                        <DarsForm />
                    </div>
                </div>
            )}

            {/* PUBLICATIONS */}

            <section className="mx-auto max-w-3xl space-y-6">
                <div className="text-center">
                    <p className="text-xs font-bold uppercase tracking-[2px] text-[#059669]">
                        Bibliothèque communautaire
                    </p>

                    <h2 className="mt-2 text-2xl font-extrabold text-[#064E3B]">
                        Les Dars publiés
                    </h2>
                </div>

                {error && (
                    <p className="rounded-2xl bg-red-50 p-5 text-center text-sm text-red-800">
                        Impossible de charger les Dars.
                    </p>
                )}

                {!error && darsList.length === 0 && (
                    <div className="rounded-3xl border-2 border-dashed border-[#DCE8E1] px-6 py-14 text-center">
                        <BookOpen
                            size={42}
                            className="mx-auto text-[#059669]"
                        />

                        <h3 className="mt-5 text-lg font-bold text-[#064E3B]">
                            Aucun Dars pour le moment
                        </h3>

                        <p className="mt-2 text-sm text-[#64748B]">
                            Les prochains enseignements apparaîtront ici.
                        </p>
                    </div>
                )}

                {darsList.map((dars, i) => {
                    const media = dars.dars_media ?? [];

                    const images = media.filter(
                        (item) => item.media_type === "image"
                    );

                    const audios = media.filter(
                        (item) => item.media_type === "audio"
                    );

                    const documents = media.filter(
                        (item) =>
                            item.media_type === "pdf" ||
                            item.media_type === "document"
                    );

                    // Autorisation d'affichage du bouton.
                    const canDelete =
                        isAdmin || dars.author_id === user.id;

                    return (
                        <Fragment key={dars.id}>
                            {i > 0 && <Guirlande />}

                            <article
                                className="monte overflow-hidden rounded-[2rem] border-4 border-white bg-white text-center shadow-xl ring-2 ring-amber-200"
                                style={{
                                    animationDelay: `${Math.min(i * 0.12, 0.6)}s`,
                                }}
                            >
                                {images.length > 0 ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                        src={images[0].file_url}
                                        alt={dars.title}
                                        className="max-h-[640px] w-full bg-[#F3F7F4] object-contain"
                                    />
                                ) : (
                                    <div className="flex h-44 items-center justify-center bg-gradient-to-br from-[#064E3B] to-[#059669] text-white">
                                        <BookOpen
                                            size={55}
                                            strokeWidth={1.3}
                                        />
                                    </div>
                                )}

                                <div className="px-6 py-7 sm:px-10">
                                    <span className="mb-3 inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
                                        Enseignement
                                    </span>

                                    <h2 className="break-words font-serif text-2xl font-bold text-[#064E3B] sm:text-3xl">
                                        {dars.title}
                                    </h2>

                                    {dars.description && (
                                        <p className="mt-4 whitespace-pre-wrap break-words font-serif text-lg leading-8 text-[#334155]">
                                            {dars.description}
                                        </p>
                                    )}

                                    {!dars.description && (
                                        <p className="mt-3 text-sm text-[#94A3A0]">
                                            Enseignement partagé avec la communauté.
                                        </p>
                                    )}

                                    {media.length > 0 && (
                                        <div className="mt-5 flex flex-wrap justify-center gap-2">
                                            {images.length > 0 && (
                                                <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-[#166534]">
                                                    <ImageIcon size={15} />
                                                    {images.length} photo(s)
                                                </span>
                                            )}

                                            {audios.length > 0 && (
                                                <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700">
                                                    <Music size={15} />
                                                    {audios.length} audio(s)
                                                </span>
                                            )}

                                            {documents.length > 0 && (
                                                <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700">
                                                    <FileText size={15} />
                                                    {documents.length} PDF
                                                </span>
                                            )}
                                        </div>
                                    )}

                                    <time
                                        dateTime={dars.published_at ?? dars.created_at}
                                        className="mt-5 block text-xs text-[#64748B]"
                                    >
                                        {new Intl.DateTimeFormat("fr-FR", {
                                            dateStyle: "long",
                                        }).format(
                                            new Date(
                                                dars.published_at ?? dars.created_at
                                            )
                                        )}
                                    </time>

                                    <div className="mt-6 border-t border-[#E5EBE7] pt-5">
                                        <Link
                                            href={`/apprentissage/${dars.slug}`}
                                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#064E3B] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#08634A]"
                                        >
                                            Consulter le Dars
                                            <ChevronRight size={17} />
                                        </Link>

                                        {canDelete && (
                                            <DeleteDarsButton
                                                darsId={dars.id}
                                            />
                                        )}
                                    </div>
                                </div>
                            </article>
                        </Fragment>
                    );
                })}
            </section>

            {/* INFORMATION */}

            <p className="flex items-start gap-3 rounded-2xl border border-[#DCEFE5] bg-[#F5FAF7] p-5 text-xs leading-6 text-[#52665C]">
                <ShieldCheck
                    size={20}
                    className="shrink-0 text-emerald-700"
                />

                Les membres et anciens membres peuvent partager des
                enseignements, des photos, des fichiers audio et des documents
                avec la communauté DETBN-UAM.
            </p>
        </div>
    );
}

/**
 * Écran de chargement pendant la récupération
 * de la session Supabase et des publications.
 */
function ApprentissageLoading() {
    return (
        <div className="mx-auto max-w-5xl animate-pulse space-y-6 p-4">
            <div className="h-64 rounded-3xl bg-emerald-100" />

            <div className="mx-auto h-12 w-56 rounded-full bg-emerald-100" />

            <div className="mx-auto max-w-3xl space-y-4">
                <div className="h-80 rounded-3xl bg-emerald-100" />
                <div className="h-80 rounded-3xl bg-emerald-100" />
            </div>
        </div>
    );
}

export default function ApprentissagePage() {
    return (
        <Suspense fallback={<ApprentissageLoading />}>
            <ApprentissageContent />
        </Suspense>
    );
}
