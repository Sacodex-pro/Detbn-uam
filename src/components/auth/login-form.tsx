"use client";

import { useActionState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Eye, EyeOff, ArrowRight } from "lucide-react";
import { useState } from "react";
import { loginAction } from "@/features/auth/actions";
import type { ActionState } from "@/features/auth/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";

const initialState: ActionState = { status: "idle" };

export function LoginForm() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "";
  const reset = searchParams.get("reset");
  const callbackError = searchParams.get("error");
  const [state, formAction, pending] = useActionState(loginAction, initialState);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {reset && (
        <Alert tone="success" title="Mot de passe mis à jour">
          Votre mot de passe a été réinitialisé. Vous pouvez maintenant vous connecter.
        </Alert>
      )}
      {callbackError && (
        <Alert tone="error">
          Le lien utilisé est invalide ou a expiré. Veuillez réessayer.
        </Alert>
      )}
      {state.status === "error" && state.message && (
        <Alert tone="error">{state.message}</Alert>
      )}

      <input type="hidden" name="next" value={next} />

      <Input
        label="Adresse e-mail"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        placeholder="vous@exemple.com"
        required
        defaultValue=""
        error={state.fieldErrors?.email?.[0]}
      />

      <div className="space-y-2">
        <Input
          label="Mot de passe"
          name="password"
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          placeholder="Votre mot de passe"
          required
          error={state.fieldErrors?.password?.[0]}
          rightSlot={
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="rounded-md p-1.5 text-[#64748B] transition hover:bg-emerald-50 hover:text-[#064E3B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064E3B]"
              aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          }
        />
        <div className="flex justify-end">
          <Link
            href="/mot-de-passe-oublie"
            className="text-sm font-medium text-[#059669] underline-offset-4 transition hover:text-[#064E3B] hover:underline"
          >
            Mot de passe oublié ?
          </Link>
        </div>
      </div>

      <Button type="submit" loading={pending} className="w-full" size="lg" rightIcon={!pending ? <ArrowRight size={18} /> : undefined}>
        {pending ? "Connexion en cours..." : "Se connecter"}
      </Button>

      <p className="text-center text-sm text-[#64748B]">
        Pas encore de compte ?{" "}
        <Link
          href="/inscription"
          className="font-semibold text-[#064E3B] underline-offset-4 transition hover:text-[#059669] hover:underline"
        >
          Créer un compte
        </Link>
      </p>
    </form>
  );
}
