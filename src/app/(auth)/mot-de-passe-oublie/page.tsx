import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata: Metadata = {
  title: "Mot de passe oublié",
  description: "Réinitialisez l'accès à votre compte DETBN-UAM.",
};

export default function MotDePasseOubliePage() {
  return (
    <div>
      <div className="mb-8">
        <p className="text-xs font-bold uppercase tracking-[2px] text-[#059669]">Accès au compte</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#064E3B] sm:text-4xl">
          Mot de passe oublié
        </h1>
        <p className="mt-3 text-[15px] leading-7 text-[#64748B]">
          Indiquez votre adresse e-mail. Nous vous enverrons un lien pour choisir un nouveau mot de passe.
        </p>
      </div>

      <div className="rounded-2xl border border-[#E5EBE7] bg-white p-6 shadow-[0_8px_30px_rgba(23,33,29,0.06)] sm:p-8">
        <ForgotPasswordForm />
      </div>
    </div>
  );
}
