"use client";

import { useActionState } from "react";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";

type State = { status: "idle" | "sent" | "error"; message?: string };

async function resendAction(_prev: State, formData: FormData): Promise<State> {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { status: "error", message: "Adresse e-mail manquante." };
  try {
    const res = await fetch("/api/auth/resend-verification", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    if (!res.ok) {
      return { status: "error", message: "Impossible d'envoyer l'e-mail pour le moment. Réessayez plus tard." };
    }
    return { status: "sent", message: "Un nouvel e-mail de vérification a été envoyé si le compte existe." };
  } catch {
    return { status: "error", message: "Impossible d'envoyer l'e-mail pour le moment. Réessayez plus tard." };
  }
}

export function ResendVerificationForm({ email }: { email: string }) {
  const [state, formAction, pending] = useActionState(resendAction, { status: "idle" } as State);

  return (
    <form action={formAction} className="mt-6 space-y-4">
      <input type="hidden" name="email" value={email} />
      {state.status === "sent" && <Alert tone="success">{state.message}</Alert>}
      {state.status === "error" && <Alert tone="error">{state.message}</Alert>}
      <Button type="submit" variant="secondary" loading={pending} className="w-full" rightIcon={!pending ? <Mail size={18} /> : undefined}>
        {pending ? "Envoi..." : "Renvoyer l'e-mail de vérification"}
      </Button>
    </form>
  );
}
