import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";

export const instant = false;

export const metadata: Metadata = {
  title: "Connexion",
  description: "Connectez-vous à votre espace DETBN-UAM.",
};

export default function ConnexionPage() {
  return (
    <div>
      <div className="mb-8">
        <p className="text-xs font-bold uppercase tracking-[2px] text-[#059669]">
          Espace membre
        </p>

        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#064E3B] sm:text-4xl">
          Connexion
        </h1>

        <p className="mt-3 text-[15px] leading-7 text-[#64748B]">
          Heureux de vous revoir. Accédez à votre espace communautaire.
        </p>
      </div>

      <div className="rounded-2xl border border-[#E5EBE7] bg-white p-6 shadow-[0_8px_30px_rgba(23,33,29,0.06)] sm:p-8">
        <Suspense
          fallback={
            <div
              className="h-72 animate-pulse rounded-xl bg-[#F5F7F5]"
              aria-hidden="true"
            />
          }
        >
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}