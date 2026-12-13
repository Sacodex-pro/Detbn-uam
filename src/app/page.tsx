import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookMarked,
  CalendarDays,
  GraduationCap,
  HeartHandshake,
  Megaphone,
  Users,
} from "lucide-react";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Accueil",
  description:
    "DETBN-UAM, la plateforme numérique du Daïra pour rassembler la communauté et partager les ressources.",
};

const quickLinks = [
  { href: "/apprentissage", label: "Apprentissage", icon: GraduationCap },
  { href: "/zikr", label: "Zikr", icon: HeartHandshake },
  { href: "/reunions", label: "Goudi al jumaas", icon: CalendarDays },
  { href: "/annonces", label: "Annonces", icon: Megaphone },
  { href: "/membres", label: "Membres", icon: Users },
  { href: "/coran", label: "Coran", icon: BookMarked },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-[#F8FAF8]">
      <PublicHeader />

      <main id="contenu">
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -left-20 -top-20 h-72 w-72 rounded-full bg-[#064E3B]/[0.05] blur-3xl animate-[float_8s_ease-in-out_infinite]" />

            <div className="absolute -bottom-16 right-0 h-80 w-80 rounded-full bg-[#C9A45C]/[0.10] blur-3xl animate-[float_10s_ease-in-out_infinite_reverse]" />

            <div className="absolute left-1/2 top-1/3 h-40 w-40 -translate-x-1/2 rounded-full bg-emerald-200/20 blur-2xl animate-[pulse-soft_5s_ease-in-out_infinite]" />

            <div
              className="absolute inset-0 opacity-[0.035]"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 1px 1px, #064E3B 1px, transparent 0)",
                backgroundSize: "28px 28px",
              }}
            />
          </div>

          <div className="relative mx-auto flex min-h-[calc(100svh-143px)] max-w-7xl flex-col items-center justify-center px-5 py-16 text-center md:min-h-[calc(100svh-76px)] lg:px-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#DCE7E1] bg-white/80 px-4 py-2 shadow-sm backdrop-blur animate-[fade-up_0.7s_ease-out_both]">
              <span className="h-2 w-2 rounded-full bg-[#C9A45C] animate-pulse" />

              <span className="text-xs font-semibold uppercase tracking-[1.2px] text-[#064E3B]">
                Communauté DETBN-UAM
              </span>
            </div>

            <p
              className="mt-8 font-arabic text-3xl leading-relaxed text-[#064E3B]/80 sm:text-4xl animate-[fade-up_0.8s_ease-out_0.1s_both]"
              dir="rtl"
              lang="ar"
            >
              بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ
            </p>

            <h1 className="mt-6 max-w-3xl text-4xl font-extrabold leading-[1.08] tracking-tight text-[#17211D] sm:text-5xl lg:text-6xl animate-[fade-up_0.9s_ease-out_0.2s_both]">
              Le Daïra,{" "}
              <span className="relative inline-block text-[#064E3B]">
                uni
                <span
                  className="absolute -bottom-1 left-0 h-[10px] w-full rounded-full bg-[#C9A45C]/25"
                  aria-hidden="true"
                />
              </span>
              .
            </h1>

            <p className="mt-5 max-w-xl text-base leading-8 text-[#52625C] sm:text-lg animate-[fade-up_0.9s_ease-out_0.3s_both]">
              Apprendre, se rappeler, s&apos;organiser — ensemble.
            </p>

            <div className="mt-9 flex flex-col items-center gap-3 sm:flex-row animate-[fade-up_0.9s_ease-out_0.4s_both]">
              <Link
                href="/inscription"
                className={buttonClasses({
                  variant: "primary",
                  size: "lg",
                })}
              >
                Rejoindre l&apos;espace
                <ArrowRight size={18} aria-hidden="true" />
              </Link>

              <Link
                href="/connexion"
                className={buttonClasses({
                  variant: "secondary",
                  size: "lg",
                })}
              >
                Se connecter
              </Link>
            </div>

            <div className="mt-14 grid w-full max-w-3xl grid-cols-3 gap-3 sm:grid-cols-6 animate-[fade-up_1s_ease-out_0.55s_both]">
              {quickLinks.map((item) => {
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="group flex flex-col items-center gap-2 rounded-2xl border border-[#E5EBE7] bg-white/70 px-2 py-4 text-center shadow-[0_1px_2px_rgba(23,33,29,0.03)] backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:border-[#CFE0D7] hover:bg-white hover:shadow-[0_10px_24px_rgba(6,78,59,0.08)]"
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-[#064E3B] transition-colors duration-300 group-hover:bg-[#064E3B] group-hover:text-white">
                      <Icon size={20} aria-hidden="true" />
                    </span>

                    <span className="text-[11px] font-semibold leading-tight text-[#52625C] group-hover:text-[#064E3B] sm:text-xs">
                      {item.label}
                    </span>
                  </Link>
                );
              })}
            </div>

            <p className="mt-10 text-xs text-[#7A8A84] animate-[fade-up_1s_ease-out_0.8s_both]">
              Espace réservé aux membres de la communauté.
            </p>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}