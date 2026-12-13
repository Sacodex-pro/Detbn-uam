import type { Metadata } from "next";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Créer un compte",
  description: "Rejoignez l'espace numérique DETBN-UAM.",
};

export default function InscriptionPage() {
  return (
    <div>
      <div className="mb-8">
        <p className="text-xs font-bold uppercase tracking-[2px] text-[#059669]">Rejoindre la communauté</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#064E3B] sm:text-4xl">
          Créer un compte
        </h1>
        <p className="mt-3 text-[15px] leading-7 text-[#64748B]">
          Rejoignez l&apos;espace DETBN-UAM pour accéder aux ressources et à la vie de la Daïra.
        </p>
      </div>

      <div className="rounded-2xl border border-[#E5EBE7] bg-white p-6 shadow-[0_8px_30px_rgba(23,33,29,0.06)] sm:p-8">
        <RegisterForm />
      </div>
    </div>
  );
}
