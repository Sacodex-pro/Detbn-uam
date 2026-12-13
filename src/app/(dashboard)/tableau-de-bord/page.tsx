import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  HandCoins,
  Megaphone,
  UserRound,
  Users,
  Sparkles,
  CalendarCheck,
  ChevronRight,
  Clock,
  Moon,
} from "lucide-react";

import { createClient } from "@/lib/supabase/server";
import PushNotifications from "@/components/push-notifications";
import AnnouncementSlideshow from "@/components/announcements/announcement-slideshow";

export const instant = false;

export const metadata: Metadata = {
  title: "Tableau de bord",
};

const TIME_ZONE = "Africa/Dakar";
const ANNOUNCEMENTS_BUCKET = "annonces";

type Announcement = {
  id: string;
  author_id: string;
  title: string;
  description: string;
  image_path: string | null;
  goudi_al_jumaa: boolean;
  created_at: string;
};

const quickActions = [
  {
    href: "/annonces",
    title: "Annonces",
    description: "Les dernières communications de la Daïra.",
    icon: Megaphone,
    accent: "bg-amber-50 text-amber-700 ring-amber-100",
    number: "01",
  },
  {
    href: "/reunions",
    title: "Goudi al jumaas",
    description: "Rencontres, activités et événements.",
    icon: CalendarDays,
    accent: "bg-blue-50 text-blue-700 ring-blue-100",
    number: "02",
  },
  {
    href: "/membres",
    title: "Membres",
    description: "Découvrez les membres de la communauté.",
    icon: Users,
    accent: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    number: "03",
  },
  {
    href: "/cotisations",
    title: "Cotisations",
    description: "Consultez le suivi des contributions.",
    icon: HandCoins,
    accent: "bg-purple-50 text-purple-700 ring-purple-100",
    number: "04",
  },
  {
    href: "/apprentissage",
    title: "Apprentissage",
    description: "Étudiez les textes avec écoute et répétition.",
    icon: BookOpen,
    accent: "bg-orange-50 text-orange-700 ring-orange-100",
    number: "05",
  },
  {
    href: "/profil",
    title: "Mon profil",
    description: "Gérez vos informations personnelles.",
    icon: UserRound,
    accent: "bg-pink-50 text-pink-700 ring-pink-100",
    number: "06",
  },
];

function getDakarDateParts(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  return Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  ) as Record<string, string>;
}

function getNextGoudiDate() {
  const now = new Date();
  const parts = getDakarDateParts(now);

  const year = Number(parts.year);
  const month = Number(parts.month);
  const day = Number(parts.day);
  const hour = Number(parts.hour);
  const minute = Number(parts.minute);

  const dakarDate = new Date(Date.UTC(year, month - 1, day));

  const daysUntilThursday =
    (4 - dakarDate.getUTCDay() + 7) % 7;

  dakarDate.setUTCDate(
    dakarDate.getUTCDate() + daysUntilThursday,
  );

  if (
    daysUntilThursday === 0 &&
    (hour > 20 || (hour === 20 && minute >= 30))
  ) {
    dakarDate.setUTCDate(dakarDate.getUTCDate() + 7);
  }

  return new Date(
    Date.UTC(
      dakarDate.getUTCFullYear(),
      dakarDate.getUTCMonth(),
      dakarDate.getUTCDate(),
      20,
      30,
    ),
  );
}

function formatGoudiDate(date: Date) {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export default async function DashboardPage() {
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("first_name")
    .eq("id", user?.id ?? "")
    .maybeSingle();

  const firstName =
    profile?.first_name ||
    (typeof user?.user_metadata?.first_name === "string"
      ? user.user_metadata.first_name
      : null) ||
    "cher membre";

  // Récupération des dernières annonces
  const { data: announcementsData, error: announcementsError } =
    await supabase
      .from("announcements")
      .select(
        "id,author_id,title,description,image_path,goudi_al_jumaa,created_at",
      )
      .order("created_at", { ascending: false })
      .limit(3);

  if (announcementsError) {
    console.error(
      "Erreur de récupération des annonces :",
      announcementsError.message,
    );
  }

  const announcements = (announcementsData ?? []) as Announcement[];

  // Génération des URL temporaires des images
  const announcementsWithImages = await Promise.all(
    announcements.map(async (announcement) => {
      if (!announcement.image_path) {
        return {
          ...announcement,
          imageUrl: null,
        };
      }

      const { data, error } = await supabase.storage
        .from(ANNOUNCEMENTS_BUCKET)
        .createSignedUrl(announcement.image_path, 3600);

      if (error) {
        console.error(
          "Erreur de chargement d'une image d'annonce :",
          error.message,
        );
      }

      return {
        ...announcement,
        imageUrl: data?.signedUrl ?? null,
      };
    }),
  );

  // Prochain rendez-vous hebdomadaire
  const nextGoudiDate = getNextGoudiDate();
  const nextGoudiFormatted = formatGoudiDate(nextGoudiDate);

  return (
    <main className="space-y-7 pb-8 sm:space-y-9">
      <style>{`
        @keyframes dashboardFadeUp {
          from {
            opacity: 0;
            transform: translateY(18px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes dashboardFloat {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-8px);
          }
        }

        @keyframes dashboardPulse {
          0%, 100% {
            opacity: .55;
            transform: scale(1);
          }
          50% {
            opacity: .9;
            transform: scale(1.08);
          }
        }

        .dashboard-appear {
          animation: dashboardFadeUp .65s ease-out both;
        }

        .dashboard-float {
          animation: dashboardFloat 5s ease-in-out infinite;
        }

        .dashboard-glow {
          animation: dashboardPulse 5s ease-in-out infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .dashboard-appear,
          .dashboard-float,
          .dashboard-glow {
            animation: none !important;
          }

          .dashboard-card,
          .dashboard-card * {
            transition: none !important;
          }
        }
      `}</style>

      {/* BIENVENUE */}
      <section className="dashboard-appear relative isolate overflow-hidden rounded-[26px] bg-[#064E3B] px-5 py-7 text-white shadow-[0_15px_45px_rgba(6,78,59,0.14)] sm:rounded-[30px] sm:px-8 sm:py-10 lg:px-10">
        <div
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
          aria-hidden="true"
        >
          <div className="absolute -right-20 -top-28 h-72 w-72 rounded-full bg-emerald-400/15 blur-3xl dashboard-glow" />
          <div className="absolute -bottom-36 left-1/3 h-72 w-72 rounded-full bg-[#C9A45C]/15 blur-3xl" />

          <div className="absolute -right-12 top-8 h-44 w-44 rounded-full border border-white/10 sm:right-10 sm:h-60 sm:w-60" />
          <div className="absolute -right-5 top-16 h-32 w-32 rounded-full border border-white/10 sm:right-17 sm:h-44 sm:w-44" />
        </div>

        <div className="relative flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-[10px] font-bold uppercase tracking-[1.5px] text-emerald-50 sm:text-xs">
            <span className="h-2 w-2 rounded-full bg-[#E7C77E] shadow-[0_0_10px_rgba(231,199,126,0.7)]" />
            Espace membre
          </span>

          <div className="dashboard-float flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-[#E7C77E] backdrop-blur-sm sm:h-14 sm:w-14">
            <Sparkles size={23} />
          </div>
        </div>

        <div className="relative mt-7 max-w-2xl sm:mt-9">
          <p className="text-sm font-medium text-emerald-100/80 sm:text-base">
            As-salâmu &apos;alaykum,
          </p>

          <h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl">
            {firstName}
            <span className="text-[#E7C77E]">.</span>
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-7 text-emerald-50/80 sm:text-base sm:leading-8">
            Bienvenue dans votre espace DETBN-UAM.
            Retrouvez vos informations, les activités de la
            communauté et toutes vos ressources au même endroit.
          </p>

          <div className="mt-6 flex items-center gap-2 text-xs font-semibold text-[#E7C77E] sm:text-sm">
            <span className="h-px w-7 bg-[#E7C77E]/70" />
            Unis par la fraternité et le savoir
          </div>
        </div>
      </section>

      {/* NOTIFICATIONS PUSH */}
      <div
        className="dashboard-appear"
        style={{ animationDelay: "80ms" }}
      >
        <PushNotifications />
      </div>

      {/* ACCÈS RAPIDES */}
      <section
        className="dashboard-appear"
        style={{ animationDelay: "100ms" }}
      >
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[2px] text-[#059669] sm:text-xs">
              Votre espace
            </p>

            <h2 className="mt-1.5 text-xl font-extrabold tracking-tight text-[#17211D] sm:text-2xl">
              Accès rapides
            </h2>

            <p className="mt-1 text-xs text-[#64748B] sm:text-sm">
              Retrouvez facilement vos différentes rubriques.
            </p>
          </div>

          <span className="mb-1 hidden rounded-full bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-[#047857] sm:inline-flex">
            6 rubriques
          </span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {quickActions.map((action, index) => {
            const Icon = action.icon;

            return (
              <Link
                key={action.href}
                href={action.href}
                className="dashboard-card dashboard-appear group relative flex min-h-[155px] flex-col overflow-hidden rounded-2xl border border-[#E5EBE7] bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#BFDCCB] hover:shadow-[0_15px_35px_rgba(6,78,59,0.09)] active:scale-[0.98] sm:min-h-[190px] sm:rounded-[22px] sm:p-5"
                style={{ animationDelay: `${150 + index * 75}ms` }}
              >
                <span className="absolute right-3 top-3 text-[10px] font-bold tracking-wider text-[#C5D0CA] sm:right-5 sm:top-5">
                  {action.number}
                </span>

                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 transition-all duration-300 group-hover:scale-110 group-hover:rotate-3 sm:h-12 sm:w-12 sm:rounded-2xl ${action.accent}`}
                >
                  <Icon size={20} strokeWidth={2} />
                </div>

                <div className="mt-4 flex flex-1 flex-col">
                  <h3 className="text-sm font-extrabold text-[#17211D] transition-colors group-hover:text-[#047857] sm:text-base">
                    {action.title}
                  </h3>

                  <p className="mt-1.5 line-clamp-2 text-[11px] leading-5 text-[#64748B] sm:text-sm sm:leading-6">
                    {action.description}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#059669] sm:text-xs">
                    Découvrir
                  </span>

                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F1F7F3] text-[#059669] transition-all duration-300 group-hover:translate-x-1 group-hover:bg-[#064E3B] group-hover:text-white">
                    <ArrowUpRight size={15} />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ACTUALITÉS ET ACTIVITÉS */}
      <section
        className="dashboard-appear grid gap-4 lg:grid-cols-2"
        style={{ animationDelay: "550ms" }}
      >
        {/* ANNONCES EN DIAPORAMA */}
        <div className="overflow-hidden rounded-2xl border border-[#E5EBE7] bg-white shadow-sm sm:rounded-[24px]">
          <div className="flex items-center justify-between border-b border-[#EEF2EF] px-5 py-5 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-100">
                <Megaphone size={19} />
              </div>

              <div>
                <h3 className="text-sm font-extrabold text-[#17211D] sm:text-base">
                  Dernières annonces
                </h3>
                <p className="mt-0.5 text-[11px] text-[#94A3A0] sm:text-xs">
                  Actualités de la Daïra
                </p>
              </div>
            </div>

            <Link
              href="/annonces"
              aria-label="Voir toutes les annonces"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F7F9F7] text-[#64748B] transition hover:bg-amber-50 hover:text-amber-700"
            >
              <ChevronRight size={19} />
            </Link>
          </div>

          <div className="p-5 sm:p-6">
            <AnnouncementSlideshow
              announcements={announcementsWithImages}
            />
          </div>
        </div>

        {/* GOUDI AL JUMAA */}
        <div className="overflow-hidden rounded-2xl border border-[#E5EBE7] bg-white shadow-sm sm:rounded-[24px]">
          <div className="flex items-center justify-between border-b border-[#EEF2EF] px-5 py-5 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-[#059669] ring-1 ring-emerald-100">
                <CalendarCheck size={19} />
              </div>

              <div>
                <h3 className="text-sm font-extrabold text-[#17211D] sm:text-base">
                  Prochain Goudi al Jumaa
                </h3>
                <p className="mt-0.5 text-[11px] text-[#94A3A0] sm:text-xs">
                  Rendez-vous spirituel hebdomadaire
                </p>
              </div>
            </div>

            <Link
              href="/reunions"
              aria-label="Voir le Goudi al Jumaa"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F7F9F7] text-[#64748B] transition hover:bg-emerald-50 hover:text-[#059669]"
            >
              <ChevronRight size={19} />
            </Link>
          </div>

          <div className="p-5 sm:p-6">
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-700 p-5 text-white sm:p-6">
              <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full border border-white/10" />
              <div className="pointer-events-none absolute -right-3 -top-3 h-28 w-28 rounded-full border border-white/10" />

              <div className="relative">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-[#E7C77E]">
                  <Moon size={25} />
                </div>

                <p className="mt-5 text-xs font-semibold uppercase tracking-[1.5px] text-emerald-200">
                  Prochain rendez-vous
                </p>

                <h4 className="mt-2 text-xl font-black sm:text-2xl">
                  Goudi al Jumaa
                </h4>

                <div className="mt-4 flex items-start gap-3">
                  <CalendarDays
                    size={19}
                    className="mt-0.5 shrink-0 text-[#E7C77E]"
                  />

                  <div>
                    <p className="text-sm font-bold capitalize">
                      {nextGoudiFormatted}
                    </p>
                    <p className="mt-1 text-xs text-emerald-200">
                      Chaque jeudi
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-3">
                  <Clock
                    size={19}
                    className="shrink-0 text-[#E7C77E]"
                  />

                  <div>
                    <p className="text-sm font-bold">20 h 30</p>
                    <p className="mt-1 text-xs text-emerald-200">
                      Heure de Dakar
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 p-4">
              <p className="text-xs leading-6 text-emerald-900">
                Préparez-vous pour ce moment de recueillement,
                de zikr et de fraternité.
              </p>
            </div>

            <Link
              href="/reunions"
              className="mt-5 inline-flex items-center gap-2 text-xs font-bold text-[#047857] transition hover:gap-3"
            >
              Accéder au rappel Goudi al Jumaa
              <ArrowUpRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* PIED DE PAGE */}
      <div
        className="dashboard-appear flex flex-col items-center justify-center gap-2 border-t border-[#E5EBE7] pt-5 text-center sm:flex-row"
        style={{ animationDelay: "650ms" }}
      >
        <Sparkles size={14} className="text-[#C9A45C]" />

        <p className="text-[11px] font-medium text-[#94A3A0] sm:text-xs">
          DETBN-UAM · Un espace de fraternité, de partage et de savoir.
        </p>
      </div>
    </main>
  );
}