import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  HandCoins,
  HeartHandshake,
  Megaphone,
  ShieldCheck,
  Users,
} from "lucide-react";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Présentation",
  description:
    "Découvrez la mission de DETBN-UAM, la plateforme numérique au service de la communauté de la Daïra.",
};

const pillars = [
  {
    icon: HeartHandshake,
    title: "Foi et fraternité",
    description:
      "Un espace qui renforce les liens, encourage l'entraide et fait vivre les valeurs de la Daïra.",
  },
  {
    icon: Users,
    title: "Communauté organisée",
    description:
      "Des outils clairs pour mieux se retrouver, communiquer et participer à la vie collective.",
  },
  {
    icon: BookOpen,
    title: "Transmission du savoir",
    description:
      "Des ressources spirituelles et pédagogiques accessibles pour apprendre et progresser.",
  },
  {
    icon: ShieldCheck,
    title: "Confiance et respect",
    description:
      "Une plateforme pensée pour protéger les informations personnelles et respecter chaque membre.",
  },
];

const commitments = [
  {
    icon: Megaphone,
    title: "Mieux informer",
    text: "Centraliser les annonces et les informations importantes de la communauté.",
  },
  {
    icon: CalendarDays,
    title: "Mieux s'organiser",
    text: "Faciliter le suivi des Goudi al jumaas, des activités et des moments de la Daïra.",
  },
  {
    icon: HandCoins,
    title: "Gérer avec clarté",
    text: "Rendre le suivi des cotisations plus lisible pour les personnes autorisées.",
  },
  {
    icon: BookOpen,
    title: "Apprendre ensemble",
    text: "Mettre les ressources utiles à disposition dans un environnement apaisant.",
  },
];

export default function PresentationPage() {
  return (
    <div className="min-h-screen bg-[#F5F7F5] text-[#17211D]">
      <PublicHeader />

      <main>
        <section className="relative overflow-hidden bg-[#064E3B] text-white">
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_20%_20%,rgba(5,150,105,0.35),transparent_60%),radial-gradient(ellipse_45%_45%_at_80%_75%,rgba(201,164,92,0.18),transparent_60%)]" />
            <div className="pattern-grid absolute inset-0 opacity-30" />
            <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full border border-white/10" />
            <div className="absolute -bottom-24 left-10 h-72 w-72 rounded-full border border-[#C9A45C]/15" />
          </div>

          <div className="relative mx-auto max-w-7xl px-5 py-16 sm:py-20 lg:px-8 lg:py-24">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-emerald-50/80 transition hover:bg-white/10 hover:text-white"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Retour à l&apos;accueil
            </Link>

            <div className="mt-8 max-w-3xl">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-4 py-2 text-xs font-medium tracking-wide text-emerald-50/90">
                <span className="h-1.5 w-1.5 rounded-full bg-[#E7C77E]" aria-hidden="true" />
                Présentation de la plateforme
              </p>
              <h1 className="mt-7 text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl">
                Une plateforme au service
                <span className="block text-[#E7C77E]">de la Daïra.</span>
              </h1>
              <p className="mt-7 max-w-2xl text-base leading-8 text-emerald-50/80 sm:text-lg">
                DETBN-UAM est née d&apos;un besoin simple : offrir à la communauté un espace numérique fiable,
                moderne et respectueux de ses valeurs, pour mieux communiquer, s&apos;organiser et transmettre.
              </p>
            </div>
          </div>
        </section>

        <section className="px-5 py-20 lg:px-8 lg:py-24">
          <div className="mx-auto max-w-7xl">
            <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
              <div className="lg:col-span-5">
                <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[3px] text-[#059669]">
                  <span className="h-px w-6 bg-[#C9A45C]" aria-hidden="true" />
                  Notre raison d&apos;être
                </p>
                <h2 className="mt-6 text-3xl font-extrabold tracking-tight text-[#064E3B] sm:text-4xl">
                  Rassembler, organiser, transmettre.
                </h2>
                <p className="mt-6 text-base leading-8 text-[#5F6F6A]">
                  La vie d&apos;une communauté mérite des outils à la hauteur. DETBN-UAM met le numérique au service
                  de la foi, de la fraternité et du partage, sans perdre la simplicité et la chaleur humaine
                  qui font l&apos;identité de la Daïra.
                </p>
                <p className="mt-4 text-base leading-8 text-[#5F6F6A]">
                  La plateforme centralise les informations, facilite la coordination des activités et donne accès
                  aux ressources utiles, dans un cadre clair et sécurisé.
                </p>
              </div>

              <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
                {pillars.map((pillar) => {
                  const Icon = pillar.icon;
                  return (
                    <div
                      key={pillar.title}
                      className="rounded-2xl border border-[#E5EBE7] bg-white p-7 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_16px_36px_rgba(23,33,29,0.08)]"
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-[#059669] ring-1 ring-emerald-100">
                        <Icon size={22} aria-hidden="true" />
                      </div>
                      <h3 className="mt-5 text-lg font-bold text-[#064E3B]">{pillar.title}</h3>
                      <p className="mt-3 text-sm leading-7 text-[#64748B]">{pillar.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-[#E5EBE7] bg-white px-5 py-20 lg:px-8 lg:py-24">
          <div className="mx-auto max-w-7xl">
            <div className="mx-auto max-w-3xl text-center">
              <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[3px] text-[#059669]">
                <span className="h-px w-6 bg-[#C9A45C]" aria-hidden="true" />
                Ce que la plateforme apporte
                <span className="h-px w-6 bg-[#C9A45C]" aria-hidden="true" />
              </p>
              <h2 className="mt-6 text-3xl font-extrabold tracking-tight text-[#064E3B] sm:text-4xl">
                Un outil concret pour le quotidien de la communauté.
              </h2>
            </div>

            <div className="mt-14 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
              {commitments.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="rounded-2xl border border-[#E5EBE7] bg-[#FBFCFB] p-7">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#064E3B] text-[#E7C77E]">
                      <Icon size={22} aria-hidden="true" />
                    </div>
                    <h3 className="mt-5 font-bold text-[#17211D]">{item.title}</h3>
                    <p className="mt-3 text-sm leading-7 text-[#64748B]">{item.text}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="px-5 py-20 lg:px-8 lg:py-24">
          <div className="mx-auto max-w-5xl rounded-[28px] border border-[#DCE7E1] bg-white p-8 shadow-[0_20px_50px_rgba(23,33,29,0.06)] sm:p-12">
            <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <p className="text-xs font-bold uppercase tracking-[3px] text-[#059669]">Esprit de la Daïra</p>
                <p className="font-amiri mt-6 text-3xl leading-relaxed text-[#064E3B] sm:text-4xl" dir="rtl" lang="ar">
                  وَتَعَاوَنُوا عَلَى الْبِرِّ وَالتَّقْوَى
                </p>
                <p className="mt-4 text-base leading-8 text-[#5F6F6A]">
                  « Entraidez-vous dans l&apos;accomplissement des bonnes œuvres et de la piété. »
                </p>
                <p className="mt-6 text-sm leading-7 text-[#64748B]">
                  Cette parole inspire l&apos;esprit de DETBN-UAM : une technologie utile, au service de l&apos;entraide,
                  de l&apos;organisation et de la transmission.
                </p>
              </div>
              <div className="lg:col-span-5">
                <div className="rounded-2xl bg-[#F5F7F5] p-6 ring-1 ring-[#E5EBE7]">
                  <p className="font-semibold text-[#17211D]">Prêt à rejoindre l&apos;espace ?</p>
                  <p className="mt-2 text-sm leading-7 text-[#64748B]">
                    Créez votre compte pour accéder aux ressources et à la vie de la communauté.
                  </p>
                  <div className="mt-6 flex flex-col gap-3">
                    <Link href="/inscription" className={buttonClasses({ variant: "primary", size: "md" })}>
                      Créer mon compte
                      <ArrowRight size={18} aria-hidden="true" />
                    </Link>
                    <Link href="/connexion" className={buttonClasses({ variant: "secondary", size: "md" })}>
                      Se connecter
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
