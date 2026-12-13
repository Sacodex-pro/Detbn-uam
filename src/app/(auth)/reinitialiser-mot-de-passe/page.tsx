import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const metadata: Metadata = {
  title: "Nouveau mot de passe",
  description: "Définissez un nouveau mot de passe pour votre compte DETBN-UAM.",
};

export default function ReinitialiserMotDePassePage() {
  return (
    <div>
      <div className="mb-8">
        <p className="text-xs font-bold uppercase tracking-[2px] text-[#059669]">Sécurité du compte</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#064E3B] sm:text-4xl">
          Nouveau mot de passe
        </h1>
        <p className="mt-3 text-[15px] leading-7 text-[#64748B]">
          Choisissez un nouveau mot de passe sécurisé pour protéger votre compte.
        </p>
      </div>

      <div className="rounded-2xl border border-[#E5EBE7] bg-white p-6 shadow-[0_8px_30px_rgba(23,33,29,0.06)] sm:p-8">
        <ResetPasswordForm />
      </div>
    </div>
  );
}
