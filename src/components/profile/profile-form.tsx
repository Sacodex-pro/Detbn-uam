"use client";

import { useActionState, useEffect, useState } from "react";
import {
  Save,
  Camera,
  UserRound,
  Trash2,
  Mail,
  Phone,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";

import { updateProfileAction } from "@/features/profile/actions";
import type { ActionState } from "@/features/auth/types";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";

const initialState: ActionState = { status: "idle" };

export type MembershipKind =
  | "nouveau_bachelier"
  | "membre"
  | "ancien";

export type ProfileFormValues = {
  firstName: string;
  lastName: string;
  phone: string;
  avatarUrl: string;
  membershipKind: MembershipKind;
};

export function ProfileForm({
  initialValues,
  email,
}: {
  initialValues: ProfileFormValues;
  email: string;
}) {
  const [state, formAction, pending] = useActionState(
    updateProfileAction,
    initialState,
  );

  const [previewUrl, setPreviewUrl] = useState(
    initialValues.avatarUrl,
  );

  const [selectedFile, setSelectedFile] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function handlePhotoChange(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      event.target.value = "";
      alert("Format non accepté. Utilisez JPG, PNG ou WEBP.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      event.target.value = "";
      alert("La photo ne doit pas dépasser 5 Mo.");
      return;
    }

    setPreviewUrl(URL.createObjectURL(file));
    setSelectedFile(true);
  }

  return (
    <form action={formAction} className="space-y-7" noValidate>
      {state.status === "success" && state.message && (
        <Alert tone="success">{state.message}</Alert>
      )}

      {state.status === "error" && state.message && (
        <Alert tone="error">{state.message}</Alert>
      )}

      {/* PHOTO */}
      <div className="flex flex-col items-center gap-4 border-b border-[#EEF2EF] pb-7 sm:flex-row">
        <div className="group relative">
          <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-[#064E3B] text-white shadow-lg ring-2 ring-emerald-100 transition duration-300 group-hover:scale-105 sm:h-28 sm:w-28">
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt="Votre photo de profil"
                className="h-full w-full object-cover"
              />
            ) : (
              <UserRound size={40} />
            )}
          </div>

          <label
            htmlFor="avatar"
            className="absolute bottom-0 right-0 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-[#E7C77E] text-[#064E3B] shadow-md transition hover:scale-110 hover:bg-white"
            title="Changer la photo"
          >
            <Camera size={17} />
          </label>
        </div>

        <div className="text-center sm:text-left">
          <h3 className="text-lg font-bold text-[#064E3B]">
            Votre photo
          </h3>

          <p className="mt-1 text-xs text-[#94A3A0]">
            JPG, PNG ou WEBP · 5 Mo maximum
          </p>

          <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
            <label
              htmlFor="avatar"
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#064E3B] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#047857]"
            >
              <Camera size={15} />
              Changer la photo
            </label>

            {initialValues.avatarUrl && (
              <button
                type="submit"
                name="removeAvatar"
                value="true"
                disabled={pending}
                className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-3 py-2 text-xs font-bold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
              >
                <Trash2 size={14} />
                Supprimer
              </button>
            )}
          </div>

          {selectedFile && (
            <p className="mt-2 flex items-center justify-center gap-1 text-xs font-semibold text-emerald-600 sm:justify-start">
              <CheckCircle2 size={14} />
              Nouvelle photo sélectionnée
            </p>
          )}
        </div>

        <input
          id="avatar"
          name="avatar"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handlePhotoChange}
          className="sr-only"
        />
      </div>

      {/* IDENTITÉ */}
      <div>
        <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-[#64748B]">
          Identité
        </h3>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Prénom"
            name="firstName"
            type="text"
            autoComplete="given-name"
            required
            defaultValue={initialValues.firstName}
            error={state.fieldErrors?.firstName?.[0]}
            placeholder="Votre prénom"
          />

          <Input
            label="Nom"
            name="lastName"
            type="text"
            autoComplete="family-name"
            required
            defaultValue={initialValues.lastName}
            error={state.fieldErrors?.lastName?.[0]}
            placeholder="Votre nom"
          />
        </div>
      </div>

      {/* CONTACT */}
      <div>
        <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-[#64748B]">
          Contact
        </h3>

        <div className="space-y-4">
          <Input
            label="Adresse e-mail"
            name="emailDisplay"
            type="email"
            value={email}
            disabled
            readOnly
            hint="Non modifiable"
            rightSlot={
              <Mail size={17} className="text-[#94A3A0]" />
            }
          />

          <Input
            label="Téléphone"
            name="phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            defaultValue={initialValues.phone}
            error={state.fieldErrors?.phone?.[0]}
            placeholder="+221 77 000 00 00"
            rightSlot={
              <Phone size={17} className="text-[#94A3A0]" />
            }
          />
        </div>
      </div>

      {/* STATUT */}
      <div>
        <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-[#64748B]">
          Statut
        </h3>

        <select
          id="membershipKind"
          name="membershipKind"
          defaultValue={initialValues.membershipKind}
          disabled={pending}
          className="w-full rounded-xl border border-[#DCE7E1] bg-white px-4 py-3.5 text-sm text-[#17211D] outline-none transition hover:border-[#BFD6CA] focus:border-[#059669] focus:ring-4 focus:ring-emerald-600/10 disabled:opacity-60"
        >
          <option value="nouveau_bachelier">
            Nouveau bachelier
          </option>

          <option value="membre">
            Membre du DETBN
          </option>

          <option value="ancien">
            Ancien du DETBN
          </option>
        </select>
      </div>

      {/* CONFIDENTIALITÉ */}
      <div className="flex items-center gap-3 rounded-xl bg-emerald-50/80 p-4">
        <ShieldCheck
          size={20}
          className="shrink-0 text-emerald-700"
        />

        <p className="text-xs leading-5 text-emerald-900">
          Vos informations personnelles restent protégées.
        </p>
      </div>

      {/* ENREGISTRER */}
      <div className="border-t border-[#EEF2EF] pt-5">
        <Button
          type="submit"
          loading={pending}
          rightIcon={!pending ? <Save size={17} /> : undefined}
          className="w-full sm:w-auto"
        >
          {pending ? "Enregistrement..." : "Enregistrer"}
        </Button>
      </div>
    </form>
  );
}