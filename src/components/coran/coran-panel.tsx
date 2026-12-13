"use client";

import { useState } from "react";
import {
    BookOpen,
    BookMarked,
    CalendarDays,
    CheckCircle2,
    CircleUserRound,
    Clock3,
    Crown,
    Play,
    Sparkles,
    Users,
    Loader2,
    ArrowRight,
    Star,
} from "lucide-react";

import {
    confirmJuzAction,
    reserveJuzAction,
    startKamilAction,
} from "../../app/(dashboard)/coran/actions";

type Kamil = {
    id: string;
    kamil_number: number;
    status: string;
    started_at: string;
};

type Assignment = {
    id: string;
    kamil_id: string;
    juz_number: number;
    user_id: string;
    reserved_at: string;
    completed_at: string | null;
    member: {
        first_name: string;
        last_name: string;
        avatar_url: string | null;
    } | null;
};

type HistoryItem = {
    id: string;
    kamil_number: number;
    started_at: string;
    completed_at: string | null;
};

type Props = {
    userId: string;
    isAdmin: boolean;
    activeKamil: Kamil | null;
    assignments: Assignment[];
    totalKamils: number;
    monthlyKamils: number;
    history: HistoryItem[];
};

const juzList = [
    ["Al-Baqara 2:1", "Al-Baqara 2:141"],
    ["Al-Baqara 2:142", "Al-Baqara 2:252"],
    ["Al-Baqara 2:253", "Al-Imran 3:92"],
    ["Al-Imran 3:93", "An-Nisa 4:23"],
    ["An-Nisa 4:24", "An-Nisa 4:147"],
    ["An-Nisa 4:148", "Al-Ma'idah 5:81"],
    ["Al-Ma'idah 5:82", "Al-An'am 6:110"],
    ["Al-An'am 6:111", "Al-A'raf 7:87"],
    ["Al-A'raf 7:88", "Al-Anfal 8:40"],
    ["Al-Anfal 8:41", "At-Tawbah 9:92"],
    ["At-Tawbah 9:93", "Hud 11:5"],
    ["Hud 11:6", "Yusuf 12:52"],
    ["Yusuf 12:53", "Ibrahim 14:52"],
    ["Al-Hijr 15:1", "An-Nahl 16:128"],
    ["Al-Isra 17:1", "Al-Kahf 18:74"],
    ["Al-Kahf 18:75", "Ta-Ha 20:135"],
    ["Al-Anbiya 21:1", "Al-Hajj 22:78"],
    ["Al-Mu'minun 23:1", "Al-Furqan 25:20"],
    ["Al-Furqan 25:21", "An-Naml 27:55"],
    ["An-Naml 27:56", "Al-Ankabut 29:45"],
    ["Al-Ankabut 29:46", "Al-Ahzab 33:30"],
    ["Al-Ahzab 33:31", "Ya-Sin 36:27"],
    ["Ya-Sin 36:28", "Az-Zumar 39:31"],
    ["Az-Zumar 39:32", "Fussilat 41:46"],
    ["Fussilat 41:47", "Al-Jathiyah 45:37"],
    ["Al-Ahqaf 46:1", "Adh-Dhariyat 51:30"],
    ["Adh-Dhariyat 51:31", "Al-Hadid 57:29"],
    ["Al-Mujadila 58:1", "At-Tahrim 66:12"],
    ["Al-Mulk 67:1", "Al-Mursalat 77:50"],
    ["An-Naba 78:1", "An-Nas 114:6"],
];

function formatDate(value: string | null) {
    if (!value) return "—";

    return new Date(value).toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "long",
        year: "numeric",
    });
}

function StatCard({
    icon: Icon,
    label,
    value,
    detail,
    delay,
}: {
    icon: typeof BookOpen;
    label: string;
    value: number | string;
    detail: string;
    delay: number;
}) {
    return (
        <div
            className="coran-appear group rounded-3xl border border-emerald-100/80 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-emerald-300 hover:shadow-xl"
            style={{ animationDelay: `${delay}ms` }}
        >
            <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-500">
                    {label}
                </p>

                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 transition duration-300 group-hover:rotate-6 group-hover:scale-110 group-hover:bg-emerald-100">
                    <Icon size={22} />
                </div>
            </div>

            <p className="mt-5 text-3xl font-black tracking-tight text-emerald-950">
                {value}
            </p>

            <p className="mt-1 text-xs text-slate-400">{detail}</p>
        </div>
    );
}

export default function CoranPanel({
    userId,
    activeKamil,
    assignments,
    totalKamils,
    monthlyKamils,
    history,
}: Props) {
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [loadingJuz, setLoadingJuz] = useState<number | null>(null);

    const completedCount = assignments.filter(
        (item) => item.completed_at
    ).length;

    const reservedCount = assignments.length;
    const availableCount = 30 - reservedCount;
    const progress = Math.round((completedCount / 30) * 100);

    const assignmentByJuz = new Map(
        assignments.map((item) => [item.juz_number, item])
    );

    async function handleAction(
        action: () => Promise<void>,
        juzNumber?: number
    ) {
        setError("");
        setLoading(true);
        setLoadingJuz(juzNumber ?? null);

        try {
            await action();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Une erreur est survenue."
            );
        } finally {
            setLoading(false);
            setLoadingJuz(null);
        }
    }

    return (
        <div className="coran-page space-y-8 pb-12">
            <style jsx global>{`
                @keyframes coranFadeUp {
                    from {
                        opacity: 0;
                        transform: translateY(24px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }

                @keyframes coranFadeIn {
                    from {
                        opacity: 0;
                    }
                    to {
                        opacity: 1;
                    }
                }

                @keyframes coranFloat {
                    0%, 100% {
                        transform: translateY(0);
                    }
                    50% {
                        transform: translateY(-9px);
                    }
                }

                @keyframes coranShine {
                    0% {
                        transform: translateX(-150%);
                    }
                    100% {
                        transform: translateX(150%);
                    }
                }

                @keyframes coranPulse {
                    0%, 100% {
                        box-shadow: 0 0 0 0 rgba(110, 231, 183, 0.3);
                    }
                    50% {
                        box-shadow: 0 0 0 12px rgba(110, 231, 183, 0);
                    }
                }

                @keyframes coranProgress {
                    from {
                        width: 0;
                    }
                }

                .coran-appear {
                    opacity: 0;
                    animation: coranFadeUp 650ms ease forwards;
                }

                .coran-fade {
                    animation: coranFadeIn 700ms ease both;
                }

                .coran-float {
                    animation: coranFloat 4s ease-in-out infinite;
                }

                .coran-shine {
                    position: relative;
                    overflow: hidden;
                    isolation: isolate;
                }

                .coran-shine::after {
                    content: "";
                    position: absolute;
                    inset: 0;
                    width: 35%;
                    background: linear-gradient(
                        90deg,
                        transparent,
                        rgba(255, 255, 255, 0.2),
                        transparent
                    );
                    transform: translateX(-150%);
                    animation: coranShine 5s ease-in-out infinite;
                    pointer-events: none;
                }

                .coran-progress {
                    animation: coranProgress 1.5s ease-out both;
                }

                .coran-pulse {
                    animation: coranPulse 2s infinite;
                }

                .coran-card {
                    opacity: 0;
                    animation: coranFadeUp 550ms ease forwards;
                    transition:
                        transform 300ms ease,
                        box-shadow 300ms ease,
                        border-color 300ms ease;
                }

                .coran-card:hover {
                    transform: translateY(-6px);
                    box-shadow: 0 18px 35px rgba(6, 78, 59, 0.09);
                }

                @media (prefers-reduced-motion: reduce) {
                    .coran-page *,
                    .coran-page *::before,
                    .coran-page *::after {
                        animation-duration: 0.01ms !important;
                        animation-iteration-count: 1 !important;
                        transition-duration: 0.01ms !important;
                    }
                }
            `}</style>

            {/* EN-TÊTE */}
            <header className="coran-appear relative overflow-hidden rounded-[30px] bg-gradient-to-br from-[#052E24] via-[#065F46] to-[#047857] p-7 text-white shadow-2xl shadow-emerald-950/10 sm:p-10">
                <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full border border-white/10" />
                <div className="absolute -right-5 -top-10 h-48 w-48 rounded-full border border-white/10" />
                <div className="absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-emerald-400/10 blur-3xl" />

                <div className="relative z-10 flex flex-col justify-between gap-8 md:flex-row md:items-center">
                    <div className="max-w-2xl">
                        <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-[2px] text-emerald-100 backdrop-blur">
                            <Sparkles size={15} />
                            Ressources spirituelles
                        </div>

                        <h1 className="mt-6 text-3xl font-black leading-tight tracking-tight sm:text-5xl">
                            Lecture collective
                            <span className="mt-1 block text-emerald-300">
                                du Saint Coran
                            </span>
                        </h1>

                        <p className="mt-5 max-w-xl text-sm leading-7 text-emerald-50/80 sm:text-base">
                            Unissons nos efforts dans la lecture du Livre
                            d'Allah. Chaque participant contribue à une
                            œuvre collective à travers les trente Juz.
                        </p>

                        <div className="mt-7 flex flex-wrap gap-3">
                            <span className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white ring-1 ring-white/10">
                                <BookOpen size={15} />
                                30 Juz
                            </span>

                            <span className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white ring-1 ring-white/10">
                                <Users size={15} />
                                Participation collective
                            </span>
                        </div>
                    </div>

                    <div className="coran-float hidden h-36 w-36 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 backdrop-blur md:flex">
                        <div className="flex h-24 w-24 items-center justify-center rounded-full border border-emerald-200/30 bg-emerald-300/10">
                            <BookOpen size={46} className="text-emerald-200" />
                        </div>
                    </div>
                </div>
            </header>

            {/* STATISTIQUES */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <StatCard
                    icon={BookMarked}
                    label="Kamils accomplis"
                    value={totalKamils}
                    detail="Depuis le début de l'activité"
                    delay={100}
                />

                <StatCard
                    icon={CalendarDays}
                    label="Ce mois-ci"
                    value={monthlyKamils}
                    detail="Kamils terminés durant le mois actuel"
                    delay={200}
                />

                <StatCard
                    icon={Users}
                    label="Juz réservés"
                    value={`${reservedCount}/30`}
                    detail="Réservations du Kamil en cours"
                    delay={300}
                />
            </div>

            {/* ERREUR */}
            {error && (
                <div
                    role="alert"
                    className="coran-fade flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-medium text-red-700"
                >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-100">
                        !
                    </span>
                    {error}
                </div>
            )}

            {!activeKamil ? (
                /* AUCUN KAMIL */
                <section className="coran-appear overflow-hidden rounded-[30px] border border-emerald-100 bg-white shadow-xl shadow-emerald-950/5">
                    <div className="coran-shine relative overflow-hidden bg-gradient-to-br from-[#064E3B] via-[#087B58] to-[#059669] p-7 text-white sm:p-10">
                        <div className="absolute -right-12 -top-12 h-52 w-52 rounded-full border border-white/10" />
                        <div className="absolute -right-4 -top-4 h-36 w-36 rounded-full border border-white/10" />

                        <div className="relative z-10">
                            <div className="coran-pulse flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20">
                                <BookOpen size={31} />
                            </div>

                            <p className="mt-7 text-xs font-bold uppercase tracking-[3px] text-emerald-200">
                                Nouvelle lecture collective
                            </p>

                            <h2 className="mt-3 text-2xl font-black sm:text-4xl">
                                Préparons notre prochain Kamil
                            </h2>

                            <p className="mt-4 max-w-xl text-sm leading-7 text-emerald-50/90">
                                Les trente Juz seront disponibles dès le
                                lancement. Chaque membre pourra choisir une
                                ou plusieurs parties et confirmer ses lectures.
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-col gap-5 p-7 sm:flex-row sm:items-center sm:justify-between sm:p-9">
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                                <p className="font-extrabold text-slate-800">
                                    Aucun Kamil en cours
                                </p>
                            </div>

                            <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                                Le prochain Kamil peut être lancé par un
                                utilisateur connecté. Tous pourront ensuite
                                participer.
                            </p>
                        </div>

                        <form
                            action={() =>
                                handleAction(() => startKamilAction())
                            }
                        >
                            <button
                                type="submit"
                                disabled={loading}
                                className="coran-shine group inline-flex min-w-[210px] items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-500 px-6 py-4 text-sm font-extrabold text-white shadow-lg shadow-emerald-600/20 transition-all duration-300 hover:-translate-y-1 hover:scale-[1.02] hover:shadow-xl hover:shadow-emerald-600/30 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {loading ? (
                                    <Loader2 size={19} className="animate-spin" />
                                ) : (
                                    <Play
                                        size={19}
                                        className="transition-transform group-hover:translate-x-1"
                                    />
                                )}

                                {loading
                                    ? "Lancement..."
                                    : "Commencer un Kamil"}
                            </button>
                        </form>
                    </div>
                </section>
            ) : (
                /* KAMIL ACTIF */
                <section className="space-y-7">
                    {/* PROGRESSION */}
                    <div className="coran-appear relative overflow-hidden rounded-[30px] bg-gradient-to-br from-[#052E24] via-[#065F46] to-[#047857] p-7 text-white shadow-xl shadow-emerald-950/10 sm:p-9">
                        <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full border border-white/10" />

                        <div className="relative z-10">
                            <div className="flex flex-col gap-7 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200/20 bg-emerald-300/10 px-4 py-2 text-xs font-bold text-emerald-100">
                                        <span className="coran-pulse h-2 w-2 rounded-full bg-emerald-300" />
                                        Kamil en cours
                                    </div>

                                    <h2 className="mt-5 text-3xl font-black sm:text-4xl">
                                        Kamil n°{activeKamil.kamil_number}
                                    </h2>

                                    <p className="mt-3 text-sm text-emerald-100/80">
                                        Commencé le{" "}
                                        {formatDate(activeKamil.started_at)}
                                    </p>
                                </div>

                                <div className="flex h-28 w-28 shrink-0 flex-col items-center justify-center rounded-3xl border border-white/15 bg-white/10 backdrop-blur">
                                    <span className="text-4xl font-black">
                                        {progress}%
                                    </span>
                                    <span className="mt-1 text-xs font-semibold text-emerald-100">
                                        Terminé
                                    </span>
                                </div>
                            </div>

                            <div className="mt-8">
                                <div className="mb-3 flex justify-between text-xs font-bold text-emerald-100">
                                    <span>
                                        {completedCount} Juz terminés
                                    </span>
                                    <span>30 Juz</span>
                                </div>

                                <div className="h-3 overflow-hidden rounded-full bg-black/20">
                                    <div
                                        className="coran-progress h-full rounded-full bg-gradient-to-r from-emerald-300 to-amber-300 shadow-lg shadow-emerald-300/30"
                                        style={{
                                            width: `${progress}%`,
                                        }}
                                    />
                                </div>

                                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                                    <div className="rounded-2xl bg-white/10 p-4">
                                        <p className="text-2xl font-black">
                                            {completedCount}
                                        </p>
                                        <p className="mt-1 text-xs text-emerald-100">
                                            Terminés
                                        </p>
                                    </div>

                                    <div className="rounded-2xl bg-white/10 p-4">
                                        <p className="text-2xl font-black">
                                            {reservedCount}
                                        </p>
                                        <p className="mt-1 text-xs text-emerald-100">
                                            Réservés
                                        </p>
                                    </div>

                                    <div className="col-span-2 rounded-2xl bg-white/10 p-4 sm:col-span-1">
                                        <p className="text-2xl font-black">
                                            {availableCount}
                                        </p>
                                        <p className="mt-1 text-xs text-emerald-100">
                                            Disponibles
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* TITRE JUZ */}
                    <div className="coran-appear flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <p className="text-xs font-extrabold uppercase tracking-[2px] text-emerald-600">
                                Participation communautaire
                            </p>

                            <h2 className="mt-2 text-2xl font-black text-emerald-950 sm:text-3xl">
                                Les 30 Juz
                            </h2>

                            <p className="mt-2 text-sm text-slate-500">
                                Réservez vos parties et confirmez vos lectures.
                            </p>
                        </div>

                        <div className="flex flex-wrap gap-2 text-xs font-semibold">
                            <span className="flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-2 text-emerald-700">
                                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                                Terminé
                            </span>

                            <span className="flex items-center gap-2 rounded-full bg-amber-50 px-3 py-2 text-amber-700">
                                <span className="h-2 w-2 rounded-full bg-amber-400" />
                                En cours
                            </span>

                            <span className="flex items-center gap-2 rounded-full bg-slate-100 px-3 py-2 text-slate-600">
                                <span className="h-2 w-2 rounded-full bg-slate-400" />
                                Disponible
                            </span>
                        </div>
                    </div>

                    {/* CARTES JUZ */}
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {juzList.map(([start, end], index) => {
                            const juzNumber = index + 1;
                            const assignment = assignmentByJuz.get(juzNumber);
                            const isMine = assignment?.user_id === userId;
                            const isCompleted = Boolean(
                                assignment?.completed_at
                            );

                            return (
                                <article
                                    key={juzNumber}
                                    className={`coran-card group relative overflow-hidden rounded-[24px] border bg-white p-5 ${isCompleted
                                            ? "border-emerald-200"
                                            : assignment
                                                ? "border-amber-200"
                                                : "border-slate-200"
                                        }`}
                                    style={{
                                        animationDelay: `${index * 55}ms`,
                                    }}
                                >
                                    <div
                                        className={`absolute right-0 top-0 h-24 w-24 rounded-bl-full opacity-60 transition-transform duration-500 group-hover:scale-150 ${isCompleted
                                                ? "bg-emerald-50"
                                                : assignment
                                                    ? "bg-amber-50"
                                                    : "bg-slate-50"
                                            }`}
                                    />

                                    <div className="relative z-10">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex items-center gap-3">
                                                <div
                                                    className={`flex h-12 w-12 items-center justify-center rounded-2xl text-lg font-black transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110 ${isCompleted
                                                            ? "bg-emerald-100 text-emerald-700"
                                                            : assignment
                                                                ? "bg-amber-100 text-amber-700"
                                                                : "bg-slate-100 text-slate-600"
                                                        }`}
                                                >
                                                    {juzNumber}
                                                </div>

                                                <div>
                                                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                                        Partie
                                                    </p>
                                                    <h3 className="text-lg font-black text-slate-900">
                                                        Juz {juzNumber}
                                                    </h3>
                                                </div>
                                            </div>

                                            <span
                                                className={`rounded-full px-3 py-1.5 text-[10px] font-extrabold ${isCompleted
                                                        ? "bg-emerald-100 text-emerald-700"
                                                        : assignment
                                                            ? "bg-amber-100 text-amber-700"
                                                            : "bg-slate-100 text-slate-600"
                                                    }`}
                                            >
                                                {isCompleted
                                                    ? "Terminé"
                                                    : assignment
                                                        ? "En cours"
                                                        : "Disponible"}
                                            </span>
                                        </div>

                                        <div className="mt-5 rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
                                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                                Début
                                            </p>

                                            <p className="mt-1 text-xs font-bold text-slate-700">
                                                {start}
                                            </p>

                                            <div className="my-3 h-px bg-slate-200" />

                                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                                Fin
                                            </p>

                                            <p className="mt-1 text-xs font-bold text-slate-700">
                                                {end}
                                            </p>
                                        </div>

                                        {assignment ? (
                                            <div className="mt-5">
                                                <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
                                                    {assignment.member?.avatar_url ? (
                                                        <img
                                                            src={assignment.member.avatar_url}
                                                            alt=""
                                                            className="h-11 w-11 rounded-full object-cover ring-2 ring-white shadow-sm"
                                                        />
                                                    ) : (
                                                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                                                            <CircleUserRound size={23} />
                                                        </div>
                                                    )}

                                                    <div className="min-w-0 flex-1">
                                                        <p className="truncate text-sm font-extrabold text-slate-800">
                                                            {assignment.member
                                                                ? `${assignment.member.first_name} ${assignment.member.last_name}`
                                                                : "Participant"}
                                                        </p>

                                                        <p className="mt-1 text-[11px] font-medium text-slate-500">
                                                            {isCompleted
                                                                ? "Lecture confirmée"
                                                                : "Lecture réservée"}
                                                        </p>
                                                    </div>

                                                    {isCompleted && (
                                                        <CheckCircle2
                                                            size={20}
                                                            className="shrink-0 text-emerald-600"
                                                        />
                                                    )}
                                                </div>

                                                {isMine && !isCompleted && (
                                                    <form
                                                        className="mt-3"
                                                        action={(formData) =>
                                                            handleAction(
                                                                () =>
                                                                    confirmJuzAction(
                                                                        formData
                                                                    ),
                                                                juzNumber
                                                            )
                                                        }
                                                    >
                                                        <input
                                                            type="hidden"
                                                            name="assignment_id"
                                                            value={assignment.id}
                                                        />

                                                        <button
                                                            type="submit"
                                                            disabled={loading}
                                                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 px-3 py-3 text-xs font-extrabold text-white shadow-md shadow-emerald-600/10 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-60"
                                                        >
                                                            {loading && loadingJuz === juzNumber ? (
                                                                <Loader2 size={16} className="animate-spin" />
                                                            ) : (
                                                                <CheckCircle2 size={16} />
                                                            )}

                                                            {loading && loadingJuz === juzNumber
                                                                ? "Confirmation..."
                                                                : "J'ai terminé ma lecture"}
                                                        </button>
                                                    </form>
                                                )}

                                                {isMine && isCompleted && (
                                                    <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-3 text-center text-xs font-bold text-emerald-700">
                                                        Vous avez confirmé cette lecture.
                                                    </p>
                                                )}
                                            </div>
                                        ) : (
                                            <form
                                                className="mt-4"
                                                action={(formData) =>
                                                    handleAction(
                                                        () =>
                                                            reserveJuzAction(
                                                                formData
                                                            ),
                                                        juzNumber
                                                    )
                                                }
                                            >
                                                <input
                                                    type="hidden"
                                                    name="juz_number"
                                                    value={juzNumber}
                                                />

                                                <button
                                                    type="submit"
                                                    disabled={loading}
                                                    className="group/button flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-3 text-xs font-extrabold text-emerald-800 transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald-500 hover:bg-emerald-600 hover:text-white disabled:opacity-60"
                                                >
                                                    {loading && loadingJuz === juzNumber ? (
                                                        <Loader2 size={16} className="animate-spin" />
                                                    ) : (
                                                        <BookOpen size={16} />
                                                    )}

                                                    {loading && loadingJuz === juzNumber
                                                        ? "Réservation..."
                                                        : "Réserver ce Juz"}

                                                    <ArrowRight
                                                        size={14}
                                                        className="transition-transform group-hover/button:translate-x-1"
                                                    />
                                                </button>
                                            </form>
                                        )}
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                </section>
            )}

            {/* HISTORIQUE */}
            <section className="coran-appear overflow-hidden rounded-[30px] border border-emerald-100 bg-white p-6 shadow-sm sm:p-8">
                <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                            <Crown size={25} />
                        </div>

                        <div>
                            <h2 className="text-xl font-black text-emerald-950">
                                Historique des Kamils
                            </h2>
                            <p className="mt-1 text-xs text-slate-500">
                                Les lectures collectives déjà accomplies.
                            </p>
                        </div>
                    </div>

                    <div className="hidden h-10 w-10 items-center justify-center rounded-full bg-amber-50 text-amber-600 sm:flex">
                        <Star size={18} />
                    </div>
                </div>

                {history.length === 0 ? (
                    <div className="mt-7 rounded-3xl border border-dashed border-slate-200 bg-slate-50 px-5 py-10 text-center">
                        <div className="coran-float mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                            <Sparkles size={26} />
                        </div>

                        <p className="mt-5 text-sm font-extrabold text-slate-700">
                            Aucun Kamil terminé pour le moment.
                        </p>

                        <p className="mt-2 text-xs text-slate-400">
                            Chaque Kamil accompli sera conservé ici.
                        </p>
                    </div>
                ) : (
                    <div className="mt-7 divide-y divide-slate-100">
                        {history.map((item, index) => (
                            <div
                                key={item.id}
                                className="coran-appear flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between"
                                style={{
                                    animationDelay: `${index * 100}ms`,
                                }}
                            >
                                <div className="flex items-center gap-4">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                                        <CheckCircle2 size={23} />
                                    </div>

                                    <div>
                                        <p className="text-sm font-black text-slate-800">
                                            Kamil n°{item.kamil_number}
                                        </p>

                                        <p className="mt-1 text-xs text-slate-500">
                                            Commencé le{" "}
                                            {formatDate(item.started_at)}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-700">
                                    <Clock3 size={15} />
                                    Terminé le {formatDate(item.completed_at)}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {/* RAPPEL */}
            <div className="coran-appear relative overflow-hidden rounded-3xl border border-amber-200 bg-gradient-to-r from-amber-50 to-[#FFFCF4] p-6">
                <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-amber-100/50 blur-2xl" />

                <div className="relative z-10 flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                        <Sparkles size={21} />
                    </div>

                    <div>
                        <p className="font-extrabold text-amber-950">
                            Une œuvre collective
                        </p>

                        <p className="mt-2 text-sm leading-7 text-amber-900/80">
                            Chaque participant contribue à cette lecture
                            collective. Réservez une ou plusieurs parties,
                            prenez le temps de les lire attentivement et
                            confirmez chaque lecture une fois terminée.
                            Qu'Allah accepte nos efforts.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
