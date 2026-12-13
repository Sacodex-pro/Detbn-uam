"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff, KeyRound } from "lucide-react";
import { resetPasswordAction } from "@/features/auth/actions";
import type { ActionState } from "@/features/auth/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";

const initialState: ActionState = { status: "idle" };

export function ResetPasswordForm() {
  const [state, formAction, pending] = useActionState(resetPasswordAction, initialState);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.status === "error" && state.message && <Alert tone="error">{state.message}</Alert>}

      <Input
        label="Nouveau mot de passe"
        name="password"
        type={showPassword ? "text" : "password"}
        autoComplete="new-password"
        placeholder="Choisissez un nouveau mot de passe"
        required
        hint="8 caractères min."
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

      <Input
        label="Confirmer le nouveau mot de passe"
        name="confirmPassword"
        type={showConfirm ? "text" : "password"}
        autoComplete="new-password"
        placeholder="Répétez le nouveau mot de passe"
        required
        error={state.fieldErrors?.confirmPassword?.[0]}
        rightSlot={
          <button
            type="button"
            onClick={() => setShowConfirm((v) => !v)}
            className="rounded-md p-1.5 text-[#64748B] transition hover:bg-emerald-50 hover:text-[#064E3B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#064E3B]"
            aria-label={showConfirm ? "Masquer la confirmation" : "Afficher la confirmation"}
            aria-pressed={showConfirm}
          >
            {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        }
      />

      <Button type="submit" loading={pending} className="w-full" size="lg" rightIcon={!pending ? <KeyRound size={18} /> : undefined}>
        {pending ? "Mise à jour..." : "Mettre à jour le mot de passe"}
      </Button>
    </form>
  );
}
