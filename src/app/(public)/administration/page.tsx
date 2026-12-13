import type { Metadata } from "next";
import Link from "next/link";
import {
    ArrowUpRight,
    Award,
    CalendarDays,
    Crown,
    GraduationCap,
    MapPin,
    ShieldCheck,
    Users,
} from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import {
    AdminBureauPanel,
    type AdminBureauRequest,
} from "./admin-bureau-panel";

export const instant = false;

export const metadata: Metadata = {
    title: "Administration | DETBN-UAM",
    description: "Administration et annuaires DETBN-UAM.",
};

// =====================================================
// TYPES
// =====================================================

type MembershipKind =
    | "nouveau_bachelier"
    | "membre"
    | "ancien";

type BureauMember = {
    bureau_member_id: string;
    user_id: string;
    first_name: string;
    last_name: string;
    avatar_url: string | null;
    post: string;
    post_label: string | null;
    started_at: string | null;
    ended_at: string | null;
};

type DirectoryMember = {
    user_id: string;
    first_name: string;
    last_name: string;
    avatar_url: string | null;
    institution: string | null;
    origin_city: string | null;
    membership_kind: MembershipKind;
    validated_at: string;
};

type ProfileSummary = {
    id: string;
    first_name: string;
    last_name: string;
    avatar_url: string | null;
    institution: string | null;
    origin_city: string | null;
};

type RawBureauRequest = {
    id: string;
    user_id: string;
    post: string;
    post_label: string | null;
    mandate_status: string;
    started_at: string | null;
    ended_at: string | null;
    status: string;
    reviewed_by: string | null;
    reviewed_at: string | null;
    rejection_reason: string | null;
    created_at: string;
};

// =====================================================
// POSTES OFFICIELS
// =====================================================

const BUREAU_POSTS: Record<string, string> = {
    president: "Président/e",
    vice_president: "Vice-président/e",
    secretaire: "Secrétaire général",
    secretaire_adjoint: "Adjoint/e SG",
    tresorier: "Trésorier/e",
    tresorier_adjoint: "Adjoint/e du trésorier",
    pcs: "P. C. Sociale",
    pcs_adjoint: "Adjoint/e PCS",
    charge_organisation: "P. C. Organisation",
    organisation_adjoint_1: "Adjoint/e 1 Organisation",
    organisation_adjoint_2: "Adjoint/e 2 Organisation",
    charge_communication: "Chargé/e de la communication",
    charge_communication_adjoint: "Adjoint/e communication",
    commissaire_comptes: "Commissaire aux comptes",
    commissaire_comptes_adjoint: "Adjoint/e commissaire aux comptes",
    commission_culturelle: "P. C. Culturelle",
    commission_culturelle_adjoint: "Adjoint/e Culturelle",
    charge_relations_exterieures: "Chargé/e des relations extérieures",
    relations_exterieures_adjoint: "Adjoint/e relations extérieures",
    commission_pedagogique: "P. C. Pédagogique",
    commission_pedagogique_adjoint: "Adjoint/e Pédagogique",
    commission_feminine: "P. C. Féminine",
    commission_feminine_adjointe_1: "Adjointe 1 Féminine",
    commission_feminine_adjointe_2: "Adjointe 2 Féminine",
};

const POST_ORDER = Object.keys(BUREAU_POSTS);

// =====================================================
// RUBRIQUES DE LA PAGE
// =====================================================

const sections = [
    {
        title: "Bureau actuel",
        description: "Les responsables",
        href: "#bureau",
        icon: ShieldCheck,
        key: "bureau",
    },
    {
        title: "Anciens bureaux",
        description: "L'historique",
        href: "#anciens-bureaux",
        icon: Award,
        key: "history",
    },
    {
        title: "Bacheliers",
        description: "La nouvelle génération",
        href: "#nouveaux-bacheliers",
        icon: GraduationCap,
        key: "bachelors",
    },
    {
        title: "Membres",
        description: "La communauté",
        href: "#membres",
        icon: Users,
        key: "members",
    },
    {
        title: "Anciens",
        description: "La transmission",
        href: "#anciens",
        icon: Crown,
        key: "anciens",
    },
] as const;

// =====================================================
// FONCTIONS UTILITAIRES
// =====================================================

function getFullName(member: {
    first_name: string;
    last_name: string;
}) {
    return (
        [member.first_name, member.last_name]
            .filter(Boolean)
            .join(" ") || "Membre"
    );
}

function getInitials(member: {
    first_name: string;
    last_name: string;
}) {
    const first = member.first_name?.trim().charAt(0) ?? "";
    const last = member.last_name?.trim().charAt(0) ?? "";

    return (first + last).toUpperCase() || "M";
}

function formatDate(date: string | null) {
    if (!date) return "Non renseignée";

    return new Intl.DateTimeFormat("fr-FR", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
    }).format(new Date(`${date.slice(0, 10)}T12:00:00Z`));
}

// =====================================================
// AVATAR
// =====================================================

function Avatar({
    member,
}: {
    member: {
        first_name: string;
        last_name: string;
        avatar_url: string | null;
    };
}) {
    const name = getFullName(member);

    return (
        <div className="admin-avatar">
            {member.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    src={member.avatar_url}
                    alt={`Photo de ${name}`}
                    className="h-full w-full object-cover"
                />
            ) : (
                <span>{getInitials(member)}</span>
            )}
        </div>
    );
}

// =====================================================
// CARTE MEMBRE
// =====================================================

function MemberCard({
    member,
    badge,
    subtitle,
}: {
    member: DirectoryMember;
    badge: string;
    subtitle: string;
}) {
    return (
        <article className="admin-member-card group">
            <div className="admin-card-top" />

            <div className="p-4 sm:p-5">
                <div className="flex min-w-0 items-center gap-3">
                    <Avatar member={member} />

                    <div className="min-w-0">
                        <h3 className="break-words text-sm font-extrabold text-[#17211D] sm:text-base">
                            {getFullName(member)}
                        </h3>

                        <span className="mt-2 inline-flex rounded-full bg-[#E8F7EF] px-2.5 py-1 text-[10px] font-bold text-[#047857]">
                            {badge}
                        </span>
                    </div>
                </div>

                <div className="mt-5 space-y-3 border-t border-[#EEF2EF] pt-4">
                    <div className="flex items-start gap-3">
                        <GraduationCap
                            size={17}
                            className="mt-0.5 shrink-0 text-[#059669]"
                        />

                        <div className="min-w-0">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
                                Établissement
                            </p>

                            <p className="mt-1 break-words text-sm font-medium text-[#475569]">
                                {member.institution || "Non renseigné"}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-start gap-3">
                        <MapPin
                            size={16}
                            className="mt-0.5 shrink-0 text-[#059669]"
                        />

                        <div className="min-w-0">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
                                Ville d'origine
                            </p>

                            <p className="mt-1 break-words text-sm font-medium text-[#475569]">
                                {member.origin_city || "Non renseignée"}
                            </p>
                        </div>
                    </div>

                    <p className="border-t border-[#EEF2EF] pt-3 text-xs text-[#94A3B8]">
                        {subtitle}
                    </p>
                </div>
            </div>
        </article>
    );
}

// =====================================================
// ÉTAT VIDE
// =====================================================

function EmptyState({
    title,
    description,
}: {
    title: string;
    description: string;
}) {
    return (
        <div className="admin-empty-state">
            <div className="admin-empty-icon">
                <Users size={24} />
            </div>

            <h3 className="mt-4 font-bold text-[#064E3B]">
                {title}
            </h3>

            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#64748B]">
                {description}
            </p>
        </div>
    );
}

// =====================================================
// TITRE DE RUBRIQUE
// =====================================================

function SectionHeading({
    title,
    count,
}: {
    title: string;
    count: number;
}) {
    return (
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
                <h2 className="text-xl font-black tracking-tight text-[#064E3B] sm:text-2xl">
                    {title}
                </h2>

                <div className="mt-2 h-1 w-12 rounded-full bg-gradient-to-r from-[#059669] to-[#D8B66A]" />
            </div>

            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#DCEFE5] bg-white px-3 py-2 text-xs font-bold text-[#047857]">
                <Users size={14} />
                {count} profil{count > 1 ? "s" : ""}
            </span>
        </div>
    );
}

// =====================================================
// PAGE ADMINISTRATION
// =====================================================

export default async function AdministrationPage() {
    const supabase = await createClient();

    // =====================================================
    // 1. DONNÉES PUBLIQUES
    // =====================================================

    const [
        currentResult,
        historyResult,
        directoryResult,
    ] = await Promise.all([
        supabase
            .from("bureau_directory_public")
            .select("*"),

        supabase
            .from("bureau_history_public")
            .select("*"),

        supabase
            .from("administrative_directory_public")
            .select("*"),
    ]);

    const currentBureau = (
        (currentResult.data ?? []) as BureauMember[]
    ).sort(
        (a, b) =>
            POST_ORDER.indexOf(a.post) -
            POST_ORDER.indexOf(b.post),
    );

    const history = (
        (historyResult.data ?? []) as BureauMember[]
    ).sort((a, b) => {
        const dateA = a.started_at ?? "";
        const dateB = b.started_at ?? "";

        return dateB.localeCompare(dateA);
    });

    const directory = (
        (directoryResult.data ?? []) as DirectoryMember[]
    );

    const newBachelors = directory.filter(
        (member) =>
            member.membership_kind === "nouveau_bachelier",
    );

    const members = directory.filter(
        (member) =>
            member.membership_kind === "membre",
    );

    const anciens = directory.filter(
        (member) =>
            member.membership_kind === "ancien",
    );

    const hasError =
        currentResult.error ||
        historyResult.error ||
        directoryResult.error;

    // =====================================================
    // 2. VÉRIFICATION ADMINISTRATEUR
    // =====================================================

    const {
        data: { user },
    } = await supabase.auth.getUser();

    let isAdmin = false;

    if (user) {
        const { data: adminResult, error: adminError } =
            await supabase.rpc("is_admin");

        isAdmin = !adminError && adminResult === true;
    }

    // =====================================================
    // 3. DEMANDES ADMINISTRATIVES
    // =====================================================

    let adminRequests: AdminBureauRequest[] = [];
    let adminRequestsError: string | null = null;

    if (isAdmin) {
        const { data: requestsData, error: requestsError } =
            await supabase
                .from("bureau_requests")
                .select(`
                    id,
                    user_id,
                    post,
                    post_label,
                    mandate_status,
                    started_at,
                    ended_at,
                    status,
                    reviewed_by,
                    reviewed_at,
                    rejection_reason,
                    created_at
                `)
                .order("created_at", { ascending: false });

        if (requestsError) {
            adminRequestsError =
                "Impossible de charger les demandes administratives. Vérifiez les permissions de lecture de bureau_requests.";
        } else {
            const rawRequests = (
                (requestsData ?? []) as RawBureauRequest[]
            );

            const profileIds = Array.from(
                new Set(
                    rawRequests.flatMap((request) =>
                        [
                            request.user_id,
                            request.reviewed_by,
                        ].filter(
                            (id): id is string => Boolean(id),
                        ),
                    ),
                ),
            );

            let profiles: ProfileSummary[] = [];

            if (profileIds.length > 0) {
                const {
                    data: profilesData,
                    error: profilesError,
                } = await supabase
                    .from("profiles")
                    .select(`
                        id,
                        first_name,
                        last_name,
                        avatar_url,
                        institution,
                        origin_city
                    `)
                    .in("id", profileIds);

                if (profilesError) {
                    adminRequestsError =
                        "Les demandes sont disponibles, mais certains profils n'ont pas pu être chargés.";
                } else {
                    profiles = (
                        profilesData ?? []
                    ) as ProfileSummary[];
                }
            }

            const profileMap = new Map(
                profiles.map((profile) => [
                    profile.id,
                    profile,
                ]),
            );

            adminRequests = rawRequests.map((request) => ({
                ...request,
                applicant:
                    profileMap.get(request.user_id) ?? null,
                reviewer: request.reviewed_by
                    ? profileMap.get(request.reviewed_by) ?? null
                    : null,
            }));
        }
    }

    // =====================================================
    // 4. STATISTIQUES
    // =====================================================

    const counts = {
        bureau: currentBureau.length,
        history: history.length,
        bachelors: newBachelors.length,
        members: members.length,
        anciens: anciens.length,
    };

    return (
        <div className="administration-page min-h-screen overflow-hidden bg-[#F5F8F5] text-[#17211D]">

            {/* =====================================================
                ANIMATIONS ET DESIGN
            ===================================================== */}

            <style>{`
                html {
                    scroll-behavior: smooth;
                }

                @keyframes adminFade {
                    from {
                        opacity: 0;
                        transform: translateY(25px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }

                @keyframes adminFloat {
                    0%, 100% {
                        transform: translateY(0);
                    }
                    50% {
                        transform: translateY(-14px);
                    }
                }

                @keyframes adminGlow {
                    0%, 100% {
                        opacity: .35;
                        transform: scale(.9);
                    }
                    50% {
                        opacity: .8;
                        transform: scale(1.15);
                    }
                }

                @keyframes adminShine {
                    from {
                        transform: translateX(-150%) skewX(-20deg);
                    }
                    to {
                        transform: translateX(250%) skewX(-20deg);
                    }
                }

                @keyframes adminZoom {
                    from {
                        opacity: 0;
                        transform: scale(.9);
                    }
                    to {
                        opacity: 1;
                        transform: scale(1);
                    }
                }

                .administration-page {
                    --admin-green: #064E3B;
                    --admin-emerald: #059669;
                    --admin-gold: #D8B66A;
                }

                /* HERO */

                .admin-hero {
                    position: relative;
                    isolation: isolate;
                    background:
                        radial-gradient(circle at 15% 20%, rgba(16,185,129,.25), transparent 35%),
                        radial-gradient(circle at 90% 80%, rgba(216,182,106,.2), transparent 35%),
                        linear-gradient(125deg, #032D23, #064E3B 55%, #08704E);
                }

                .admin-hero::before {
                    content: "";
                    position: absolute;
                    inset: 0;
                    z-index: -1;
                    opacity: .1;
                    background-image:
                        linear-gradient(rgba(255,255,255,.2) 1px, transparent 1px),
                        linear-gradient(90deg, rgba(255,255,255,.2) 1px, transparent 1px);
                    background-size: 45px 45px;
                }

                .admin-orb {
                    position: absolute;
                    border: 1px solid rgba(255,255,255,.15);
                    border-radius: 999px;
                    pointer-events: none;
                    animation: adminFloat 8s ease-in-out infinite;
                }

                .admin-orb-one {
                    width: 260px;
                    height: 260px;
                    top: -130px;
                    right: 8%;
                }

                .admin-orb-two {
                    width: 150px;
                    height: 150px;
                    bottom: -85px;
                    left: 10%;
                    border-color: rgba(216,182,106,.4);
                    animation-delay: -3s;
                }

                .admin-orb-three {
                    width: 90px;
                    height: 90px;
                    top: 35%;
                    right: 28%;
                    border: 0;
                    background: rgba(216,182,106,.18);
                    filter: blur(25px);
                    animation: adminGlow 5s ease-in-out infinite;
                }

                .admin-hero-content {
                    animation: adminFade .9s both;
                }

                /* CARTES DE NAVIGATION */

                .admin-section-card {
                    position: relative;
                    overflow: hidden;
                    border: 1px solid #E5EBE7;
                    background: white;
                    border-radius: 22px;
                    animation: adminFade .7s both;
                    transition:
                        transform .4s cubic-bezier(.2,.8,.2,1),
                        box-shadow .4s ease,
                        border-color .4s ease;
                }

                .admin-section-card:nth-child(1) {
                    animation-delay: .05s;
                }

                .admin-section-card:nth-child(2) {
                    animation-delay: .12s;
                }

                .admin-section-card:nth-child(3) {
                    animation-delay: .19s;
                }

                .admin-section-card:nth-child(4) {
                    animation-delay: .26s;
                }

                .admin-section-card:nth-child(5) {
                    animation-delay: .33s;
                }

                .admin-section-card::after {
                    content: "";
                    position: absolute;
                    top: 0;
                    left: 0;
                    width: 40%;
                    height: 100%;
                    pointer-events: none;
                    background: linear-gradient(
                        90deg,
                        transparent,
                        rgba(255,255,255,.5),
                        transparent
                    );
                    transform: translateX(-150%) skewX(-20deg);
                }

                .admin-section-card:hover {
                    transform: translateY(-8px);
                    border-color: #A7D9BF;
                    box-shadow: 0 22px 45px rgba(6,78,59,.12);
                }

                .admin-section-card:hover::after {
                    animation: adminShine .8s ease;
                }

                .admin-section-icon {
                    transition: transform .45s ease;
                }

                .admin-section-card:hover .admin-section-icon {
                    transform: rotate(-10deg) scale(1.12);
                }

                .admin-section-arrow {
                    transition: transform .35s ease;
                }

                .admin-section-card:hover .admin-section-arrow {
                    transform: translate(4px, -4px);
                }

                .admin-section-count {
                    transition: transform .35s ease;
                }

                .admin-section-card:hover .admin-section-count {
                    transform: scale(1.15);
                }

                /* RUBRIQUES */

                .admin-content-section {
                    scroll-margin-top: 100px;
                    animation: adminFade .8s both;
                }

                .admin-content-section:nth-of-type(2) {
                    animation-delay: .1s;
                }

                /* CARTES MEMBRES ET BUREAU */

                .admin-member-card,
                .admin-bureau-card,
                .admin-history-card {
                    position: relative;
                    overflow: hidden;
                    border: 1px solid #E5EBE7;
                    border-radius: 20px;
                    background: white;
                    box-shadow: 0 5px 20px rgba(23,33,29,.035);
                    animation: adminFade .7s both;
                    transition:
                        transform .4s cubic-bezier(.2,.8,.2,1),
                        box-shadow .4s ease,
                        border-color .4s ease;
                }

                .admin-member-card:hover,
                .admin-bureau-card:hover {
                    transform: translateY(-7px);
                    border-color: rgba(5,150,105,.35);
                    box-shadow: 0 20px 40px rgba(6,78,59,.11);
                }

                .admin-history-card:hover {
                    transform: translateX(5px);
                    border-color: rgba(216,182,106,.6);
                    box-shadow: 0 12px 30px rgba(6,78,59,.08);
                }

                .admin-card-top {
                    height: 4px;
                    background: linear-gradient(
                        90deg,
                        #064E3B,
                        #059669,
                        #D8B66A
                    );
                    background-size: 200% 100%;
                    animation: adminShine 5s linear infinite;
                }

                /* AVATAR */

                .admin-avatar {
                    display: flex;
                    width: 62px;
                    height: 62px;
                    flex-shrink: 0;
                    align-items: center;
                    justify-content: center;
                    overflow: hidden;
                    border: 2px solid #DCEFE5;
                    border-radius: 17px;
                    background: linear-gradient(135deg, #E8F7EF, #D1FAE5);
                    color: #047857;
                    font-size: 17px;
                    font-weight: 900;
                    transition:
                        transform .4s ease,
                        border-radius .4s ease;
                }

                .admin-avatar img {
                    transition: transform .5s ease;
                }

                .admin-member-card:hover .admin-avatar,
                .admin-bureau-card:hover .admin-avatar {
                    transform: rotate(-4deg) scale(1.06);
                    border-radius: 50%;
                }

                .admin-member-card:hover .admin-avatar img,
                .admin-bureau-card:hover .admin-avatar img {
                    transform: scale(1.12);
                }

                /* ÉTAT VIDE */

                .admin-empty-state {
                    padding: 35px 20px;
                    text-align: center;
                    border: 1px dashed #C9DED2;
                    border-radius: 22px;
                    background:
                        radial-gradient(circle at 50% 0%, rgba(5,150,105,.07), transparent 60%),
                        white;
                    animation: adminFade .8s both;
                    transition: border-color .4s ease;
                }

                .admin-empty-state:hover {
                    border-color: #059669;
                }

                .admin-empty-icon {
                    display: flex;
                    width: 55px;
                    height: 55px;
                    align-items: center;
                    justify-content: center;
                    margin: 0 auto;
                    border-radius: 17px;
                    background: #E8F7EF;
                    color: #059669;
                    animation: adminFloat 4s ease-in-out infinite;
                }

                /* ANIMATION D'ENTRÉE */

                .admin-content-section .admin-member-card:nth-child(1),
                .admin-content-section .admin-bureau-card:nth-child(1) {
                    animation-delay: .05s;
                }

                .admin-content-section .admin-member-card:nth-child(2),
                .admin-content-section .admin-bureau-card:nth-child(2) {
                    animation-delay: .12s;
                }

                .admin-content-section .admin-member-card:nth-child(3),
                .admin-content-section .admin-bureau-card:nth-child(3) {
                    animation-delay: .19s;
                }

                .admin-content-section .admin-member-card:nth-child(4),
                .admin-content-section .admin-bureau-card:nth-child(4) {
                    animation-delay: .26s;
                }

                /* ACCESSIBILITÉ */

                @media (prefers-reduced-motion: reduce) {
                    *,
                    *::before,
                    *::after {
                        animation-duration: .01ms !important;
                        animation-iteration-count: 1 !important;
                        transition-duration: .01ms !important;
                        scroll-behavior: auto !important;
                    }
                }

                @media (max-width: 640px) {
                    .admin-orb-one {
                        width: 190px;
                        height: 190px;
                    }

                    .admin-orb-two {
                        width: 110px;
                        height: 110px;
                    }

                    .admin-section-card:hover,
                    .admin-member-card:hover,
                    .admin-bureau-card:hover {
                        transform: translateY(-3px);
                    }
                }
            `}</style>

            <PublicHeader />

            <main>

                {/* =====================================================
                    HERO
                ===================================================== */}

                <section className="admin-hero relative overflow-hidden text-white">
                    <div className="pointer-events-none absolute inset-0">
                        <div className="admin-orb admin-orb-one" />
                        <div className="admin-orb admin-orb-two" />
                        <div className="admin-orb admin-orb-three" />

                        <div className="absolute left-[20%] top-[30%] h-2 w-2 rounded-full bg-[#E7C77E] animate-pulse" />

                        <div className="absolute right-[35%] top-[65%] h-1.5 w-1.5 rounded-full bg-emerald-200 animate-ping" />
                    </div>

                    <div className="admin-hero-content relative mx-auto max-w-7xl px-5 py-14 sm:py-18 lg:px-8 lg:py-20">
                        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-bold text-emerald-50">
                            <ShieldCheck
                                size={15}
                                className="text-[#E7C77E]"
                            />
                            DETBN-UAM
                        </span>

                        <h1 className="mt-6 text-4xl font-black tracking-tight sm:text-5xl lg:text-6xl">
                            Administration

                            <span className="mt-1 block bg-gradient-to-r from-[#F9E8BD] to-[#D8B66A] bg-clip-text text-transparent">
                                & Communauté
                            </span>
                        </h1>

                        <p className="mt-4 text-sm text-emerald-50/75 sm:text-base">
                            Les membres de notre Daïra.
                        </p>
                    </div>

                    <div className="absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r from-transparent via-[#D8B66A] to-transparent opacity-70" />
                </section>

                {/* =====================================================
                    CONTENU
                ===================================================== */}

                <section className="mx-auto max-w-7xl px-5 py-10 sm:py-12 lg:px-8 lg:py-14">

                    {/* PANNEAU ADMIN */}

                    {isAdmin && (
                        <div className="mb-12" id="gestion-bureau">
                            <AdminBureauPanel
                                requests={adminRequests}
                                loadError={adminRequestsError}
                            />
                        </div>
                    )}

                    {hasError ? (
                        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
                            Impossible de charger les annuaires.
                        </div>
                    ) : (
                        <>

                            {/* =====================================================
                                NAVIGATION DES RUBRIQUES
                            ===================================================== */}

                            <div className="mb-8">
                                <p className="text-xs font-bold uppercase tracking-[2px] text-emerald-600">
                                    Explorer
                                </p>

                                <h2 className="mt-2 text-2xl font-black text-[#064E3B] sm:text-3xl">
                                    Nos espaces
                                </h2>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                {sections
                                    .filter(
                                        (section) =>
                                            section.key !== "history" &&
                                            section.key !== "members"
                                    )
                                    .map((section) => {
                                        const Icon = section.icon;

                                        const count = counts[section.key];

                                        return (
                                            <Link
                                                key={section.key}
                                                href={section.href}
                                                className="admin-section-card group p-5 sm:p-6"
                                            >
                                                <div className="flex items-start justify-between">
                                                    <div className="admin-section-icon flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E8F7EF] text-[#047857] sm:h-14 sm:w-14">
                                                        <Icon size={25} />
                                                    </div>

                                                    <ArrowUpRight
                                                        size={21}
                                                        className="admin-section-arrow text-slate-400"
                                                    />
                                                </div>

                                                <div className="mt-6 flex items-end justify-between gap-3">
                                                    <div>
                                                        <h3 className="text-base font-extrabold text-[#064E3B] sm:text-lg">
                                                            {section.title}
                                                        </h3>

                                                        <p className="mt-1 text-sm text-slate-500">
                                                            {section.description}
                                                        </p>
                                                    </div>

                                                    <span className="admin-section-count text-3xl font-black text-[#059669]">
                                                        {count}
                                                    </span>
                                                </div>
                                            </Link>
                                        );
                                    })}
                            </div>

                            {/* =====================================================
                                BUREAU ACTUEL
                            ===================================================== */}

                            <section
                                id="bureau"
                                className="admin-content-section mt-16"
                            >
                                <SectionHeading
                                    title="Bureau actuel"
                                    count={currentBureau.length}
                                />

                                {currentBureau.length === 0 ? (
                                    <EmptyState
                                        title="Bureau en cours de constitution"
                                        description="Les responsables apparaîtront ici après validation."
                                    />
                                ) : (
                                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                                        {currentBureau.map((person) => (
                                            <article
                                                key={person.bureau_member_id}
                                                className="admin-bureau-card"
                                            >
                                                <div className="admin-card-top" />

                                                <div className="p-5">
                                                    <div className="flex items-center gap-3">
                                                        <Avatar member={person} />

                                                        <div className="min-w-0">
                                                            <p className="text-[10px] font-bold uppercase tracking-wider text-[#059669]">
                                                                Fonction officielle
                                                            </p>

                                                            <h3 className="mt-1 break-words text-sm font-extrabold text-[#064E3B]">
                                                                {BUREAU_POSTS[person.post] ??
                                                                    person.post_label ??
                                                                    "Responsable"}
                                                            </h3>

                                                            <p className="mt-1 break-words text-sm font-semibold text-[#17211D]">
                                                                {getFullName(person)}
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <div className="mt-5 flex items-center gap-2 border-t border-[#EEF2EF] pt-4 text-xs text-[#64748B]">
                                                        <CalendarDays size={15} />
                                                        Début : {formatDate(person.started_at)}
                                                    </div>
                                                </div>
                                            </article>
                                        ))}
                                    </div>
                                )}
                            </section>

                            {/* =====================================================
                                ANCIENS BUREAUX
                            ===================================================== */}

                            <section
                                id="anciens-bureaux"
                                className="admin-content-section mt-16"
                            >
                                <SectionHeading
                                    title="Anciens bureaux"
                                    count={history.length}
                                />

                                {history.length === 0 ? (
                                    <EmptyState
                                        title="Aucun ancien mandat enregistré"
                                        description="L'historique apparaîtra ici après l'archivage des mandats."
                                    />
                                ) : (
                                    <div className="space-y-3">
                                        {history.map((person) => (
                                            <article
                                                key={person.bureau_member_id}
                                                className="admin-history-card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                                            >
                                                <div className="flex items-center gap-3">
                                                    <Avatar member={person} />

                                                    <div className="min-w-0">
                                                        <h3 className="break-words text-sm font-extrabold text-[#064E3B]">
                                                            {getFullName(person)}
                                                        </h3>

                                                        <p className="mt-1 text-sm text-[#64748B]">
                                                            {BUREAU_POSTS[person.post] ??
                                                                person.post_label ??
                                                                "Ancien responsable"}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#64748B]">
                                                    <span>
                                                        Début : {formatDate(person.started_at)}
                                                    </span>

                                                    <span>
                                                        Fin : {formatDate(person.ended_at)}
                                                    </span>
                                                </div>
                                            </article>
                                        ))}
                                    </div>
                                )}
                            </section>

                            {/* =====================================================
                                NOUVEAUX BACHELIERS
                            ===================================================== */}

                            <section
                                id="nouveaux-bacheliers"
                                className="admin-content-section mt-16"
                            >
                                <SectionHeading
                                    title="Nouveaux bacheliers"
                                    count={newBachelors.length}
                                />

                                {newBachelors.length === 0 ? (
                                    <EmptyState
                                        title="Aucun nouveau bachelier validé"
                                        description="Les profils apparaîtront après validation administrative."
                                    />
                                ) : (
                                    <div className="grid gap-4 min-[480px]:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                                        {newBachelors.map((member) => (
                                            <MemberCard
                                                key={member.user_id}
                                                member={member}
                                                badge="Nouveau bachelier"
                                                subtitle={`Validation : ${formatDate(member.validated_at)}`}
                                            />
                                        ))}
                                    </div>
                                )}
                            </section>

                            {/* =====================================================
                                MEMBRES
                            ===================================================== */}

                            <section
                                id="membres"
                                className="admin-content-section mt-16"
                            >
                                <SectionHeading
                                    title="Membres"
                                    count={members.length}
                                />

                                {members.length === 0 ? (
                                    <EmptyState
                                        title="Aucun membre enregistré"
                                        description="Les profils reconnus comme membres apparaîtront ici."
                                    />
                                ) : (
                                    <div className="grid gap-4 min-[480px]:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                                        {members.map((member) => (
                                            <MemberCard
                                                key={member.user_id}
                                                member={member}
                                                badge="Membre"
                                                subtitle={`Validation : ${formatDate(member.validated_at)}`}
                                            />
                                        ))}
                                    </div>
                                )}
                            </section>

                            {/* =====================================================
                                ANCIENS
                            ===================================================== */}

                            <section
                                id="anciens"
                                className="admin-content-section mt-16"
                            >
                                <SectionHeading
                                    title="Anciens"
                                    count={anciens.length}
                                />

                                {anciens.length === 0 ? (
                                    <EmptyState
                                        title="Aucun ancien enregistré"
                                        description="Les anciens validés apparaîtront ici."
                                    />
                                ) : (
                                    <div className="grid gap-4 min-[480px]:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                                        {anciens.map((member) => (
                                            <MemberCard
                                                key={member.user_id}
                                                member={member}
                                                badge="Ancien"
                                                subtitle={`Validation : ${formatDate(member.validated_at)}`}
                                            />
                                        ))}
                                    </div>
                                )}
                            </section>
                        </>
                    )}
                </section>
            </main>

            <PublicFooter />
        </div>
    );
}