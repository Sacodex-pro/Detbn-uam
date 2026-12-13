import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { MailCheck, ArrowRight, Inbox } from "lucide-react";
import { ResendVerificationForm } from "@/components/auth/resend-verification-form";
import { buttonClasses } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Vérification de l'e-mail",
  description: "Confirmez votre adresse e-mail pour activer votre compte DETBN-UAM.",
};

async function VerificationContent({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  const { email } = await searchParams;
  const safeEmail = typeof email === "string" ? email : "";

  return (
    <>
      <div className="flex items-start gap-4 rounded-2xl bg-emerald-50/70 p-5 ring-1 ring-emerald-100">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-[#059669] shadow-sm ring-1 ring-emerald-100">
          <MailCheck size={24} aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="font-semibold text-[#064E3B]">Un e-mail de confirmation vous attend</p>
          <p className="mt-1 text-sm leading-6 text-[#52625C]">
            {safeEmail ? (
              <>Nous l&apos;avons envoyé à <span className="font-medium text-[#17211D] break-all">{safeEmail}</span>.</>
            ) : (
              "Consultez la boîte de réception associée à votre compte."
            )}
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-3 text-sm text-[#64748B]">
        <div className="flex gap-3">
          <Inbox size={18} className="mt-0.5 shrink-0 text-[#059669]" aria-hidden="true" />
          <p>Pensez à vérifier vos courriers indésirables si vous ne voyez rien dans votre boîte de réception.</p>
        </div>
        <p>Le lien de confirmation est personnel. Une fois votre adresse vérifiée, vous pourrez vous connecter.</p>
      </div>

      {safeEmail ? (
        <ResendVerificationForm email={safeEmail} />
      ) : (
        <p className="mt-6 rounded-xl border border-[#E5EBE7] bg-[#F9FBFA] px-4 py-3 text-sm text-[#64748B]">
          Si vous n&apos;avez pas reçu l&apos;e-mail, retournez sur la page d&apos;inscription pour réessayer avec la bonne adresse.
        </p>
      )}
    </>
  );
}

export default function VerificationPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  return (
    <div>
      <div className="mb-8">
        <p className="text-xs font-bold uppercase tracking-[2px] text-[#059669]">Activation du compte</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#064E3B] sm:text-4xl">
          Vérifiez votre e-mail
        </h1>
        <p className="mt-3 text-[15px] leading-7 text-[#64748B]">
          Nous avons envoyé un lien de confirmation à votre adresse e-mail. Cliquez sur ce lien pour activer votre compte.
        </p>
      </div>

      <div className="rounded-2xl border border-[#E5EBE7] bg-white p-6 shadow-[0_8px_30px_rgba(23,33,29,0.06)] sm:p-8">
        <Suspense fallback={<div className="h-40 animate-pulse rounded-xl bg-[#F5F7F5]" aria-hidden="true" />}>
          <VerificationContent searchParams={searchParams} />
        </Suspense>

        <div className="mt-6 border-t border-[#E5EBE7] pt-6">
          <Link href="/connexion" className={buttonClasses({ variant: "primary", size: "md", className: "w-full" })}>
            Aller à la connexion
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
