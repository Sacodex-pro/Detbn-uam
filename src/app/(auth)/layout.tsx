import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, HeartHandshake, ShieldCheck, Sparkles } from "lucide-react";
import { Logo } from "@/components/ui/logo";

export const metadata: Metadata = {
  title: "Espace membre",
};

const highlights = [
  {
    icon: HeartHandshake,
    title: "Une communauté réunie",
    description: "Retrouvez la Daïra dans un espace sobre, chaleureux et organisé.",
  },
  {
    icon: ShieldCheck,
    title: "Un accès sécurisé",
    description: "Vos informations personnelles sont protégées et accessibles uniquement selon vos droits.",
  },
  {
    icon: Sparkles,
    title: "Une expérience soignée",
    description: "Une interface claire, moderne et agréable sur mobile comme sur ordinateur.",
  },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#F5F7F5]">
      <div className="grid min-h-screen lg:grid-cols-2">
        {/* Brand panel */}
        <div className="relative hidden overflow-hidden bg-[#064E3B] text-white lg:flex lg:flex-col lg:justify-between">
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_20%_20%,rgba(5,150,105,0.35),transparent_60%),radial-gradient(ellipse_50%_50%_at_80%_80%,rgba(201,164,92,0.18),transparent_60%)]" />
            <div className="pattern-grid absolute inset-0 opacity-35" />
            <div className="absolute -left-24 top-24 h-72 w-72 rounded-full border border-white/10" />
            <div className="absolute -bottom-20 -right-16 h-80 w-80 rounded-full border border-[#C9A45C]/15" />
            <div className="absolute right-20 top-20 h-1.5 w-1.5 rounded-full bg-[#E7C77E]/80" />
          </div>

          <div className="relative p-10 xl:p-14">
            <Logo tone="light" />
          </div>

          <div className="relative px-10 pb-10 xl:px-14 xl:pb-14">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-4 py-2 text-xs font-medium tracking-wide text-emerald-50/90">
              <span className="h-1.5 w-1.5 rounded-full bg-[#E7C77E]" aria-hidden="true" />
              Plateforme communautaire DETBN-UAM
            </p>

            <p className="font-amiri mt-8 text-4xl leading-snug text-[#E7C77E]/90" dir="rtl" lang="ar">
              السَّلَامُ عَلَيْكُمْ
            </p>
            <h1 className="mt-5 max-w-lg text-4xl font-extrabold leading-[1.15] tracking-tight text-white xl:text-5xl">
              Un espace digne de
              <span className="block text-[#E7C77E]">notre communauté.</span>
            </h1>
            <p className="mt-6 max-w-md text-base leading-8 text-emerald-50/78">
              Retrouvez la vie de la Daïra en un seul endroit : communication, organisation,
              ressources spirituelles et apprentissage.
            </p>

            <div className="mt-10 space-y-5">
              {highlights.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="flex gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#E7C77E] ring-1 ring-white/10">
                      <Icon size={20} aria-hidden="true" />
                    </div>
                    <div>
                      <p className="font-semibold text-white">{item.title}</p>
                      <p className="mt-1 text-sm leading-6 text-emerald-50/68">{item.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="relative border-t border-white/10 px-10 py-6 xl:px-14">
            <p className="text-sm text-emerald-100/60">
              « Unis dans la foi, la fraternité et le partage. »
            </p>
          </div>
        </div>

        {/* Form panel */}
        <div className="flex min-h-screen flex-col">
          <div className="flex items-center justify-between px-5 py-5 sm:px-8 lg:px-12 lg:py-8">
            <div className="lg:invisible">
              <Logo size="sm" />
            </div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[#52625C] transition hover:bg-white hover:text-[#064E3B]"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Retour à l&apos;accueil
            </Link>
          </div>

          <div className="flex flex-1 items-center justify-center px-5 py-6 sm:px-8 lg:px-12 lg:py-10">
            <div className="w-full max-w-[480px]">{children}</div>
          </div>

          <div className="px-5 py-6 text-center text-xs text-[#64748B] sm:px-8 lg:px-12">
            © 2026 DETBN-UAM &middot; Espace communautaire
          </div>
        </div>
      </div>
    </div>
  );
}
