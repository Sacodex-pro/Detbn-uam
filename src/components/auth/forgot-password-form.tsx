"use client";

import { useActionState } from "react";
import Link from "next/link";
import { ArrowLeft, Mail } from "lucide-react";
import { forgotPasswordAction } from "@/features/auth/actions";
import type { ActionState } from "@/features/auth/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";

const initialState: ActionState = { status: "idle" };

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(forgotPasswordAction, initialState);

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.status === "success" && state.message && (
        <Alert tone="success" title="Demande envoyée">
          {state.message}
        </Alert>
      )}
      {state.status === "error" && state.message && (
        <Alert tone="error">{state.message}</Alert>
      )}

      <Input
        label="Adresse e-mail"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        placeholder="vous@exemple.com"
        required
        error={state.fieldErrors?.email?.[0]}
      />

      <Button type="submit" loading={pending} className="w-full" size="lg" rightIcon={!pending ? <Mail size={18} /> : undefined}>
        {pending ? "Envoi en cours..." : "Envoyer le lien"}
      </Button>

      <div className="text-center">
        <Link
          href="/connexion"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#064E3B] underline-offset-4 transition hover:text-[#059669] hover:underline"
        >
          <ArrowLeft size={16} />
          Retour à la connexion
        </Link>
      </div>
    </form>
  );
}
