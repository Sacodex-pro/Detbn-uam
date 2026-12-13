import type { Metadata } from "next";
import { HandCoins } from "lucide-react";

export const metadata: Metadata = { title: "Cotisations" };

export default function Page() {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[2px] text-[#059669]">Espace membre</p>
        <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#064E3B] sm:text-3xl">Cotisations</h2>
        <p className="mt-2 text-sm leading-7 text-[#64748B]">Le suivi des cotisations sera disponible ici pour les personnes autorisées.</p>
      </div>
      <div className="rounded-2xl border border-[#E5EBE7] bg-white p-8 shadow-sm sm:p-10">
        <div className="flex max-w-lg flex-col items-start gap-5">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-[#059669] ring-1 ring-emerald-100">
            <HandCoins size={26} aria-hidden="true" />
          </div>
          <div>
            <p className="text-lg font-semibold text-[#17211D]">Cette section est en cours de mise en place</p>
            <p className="mt-2 text-sm leading-7 text-[#64748B]">La gestion des périodes, des paiements et de l&apos;historique sera connectée à la base de données avec des contrôles d&apos;accès stricts.</p>
          </div>
          <span className="inline-flex items-center rounded-full bg-[#F7F0DD] px-3 py-1 text-xs font-semibold text-[#7A5A1F] ring-1 ring-[#ECDCAE]">Bientôt disponible</span>
        </div>
      </div>
    </div>
  );
}
