
"use client";

import { useActionState, useMemo, useState } from "react";
import Link from "next/link";
import {
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  Check,
  X,
  UserRound,
  Mail,
  Phone,
  GraduationCap,
  Building2,
  ShieldCheck,
  LockKeyhole,
  ClipboardCheck,
} from "lucide-react";

import { registerAction } from "@/features/auth/actions";
import type { ActionState } from "@/features/auth/types";

import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";

const initialState: ActionState = {
  status: "idle",
};

const selectClassName =
  "w-full rounded-xl border border-[#DCE8E1] bg-white px-4 py-3 text-sm text-[#183B2D] outline-none transition focus:border-[#059669] focus:ring-2 focus:ring-emerald-100";

const labelClassName = "mb-2 block text-sm font-medium text-[#183B2D]";

const errorClassName = "mt-1.5 text-xs text-red-600";

const navigationButtonClass =
  "inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition duration-200 disabled:cursor-not-allowed disabled:opacity-50";

// Les 24 postes officiels du bureau DETBN-UAM.
const BUREAU_POSTS = [
  { value: "president", label: "Président/e" },
  { value: "vice_president", label: "Vice-président/e" },
  { value: "secretaire", label: "Secrétaire général" },
  { value: "secretaire_adjoint", label: "Adjoint/e SG" },
  { value: "tresorier", label: "Trésorier/e" },
  { value: "tresorier_adjoint", label: "Adjoint/e du trésorier" },

  { value: "pcs", label: "P. C. Sociale" },
  { value: "pcs_adjoint", label: "Adjoint/e PCS" },

  { value: "charge_organisation", label: "P. C. Organisation" },
  { value: "organisation_adjoint_1", label: "Adjoint/e 1 Organisation" },
  { value: "organisation_adjoint_2", label: "Adjoint/e 2 Organisation" },

  { value: "charge_communication", label: "Chargé/e de la communication" },
  { value: "charge_communication_adjoint", label: "Adjoint/e communication" },

  { value: "commissaire_comptes", label: "Commissaire aux comptes" },
  {
    value: "commissaire_comptes_adjoint",
    label: "Adjoint/e commissaire aux comptes",
  },

  { value: "commission_culturelle", label: "P. C. Culturelle" },
  {
    value: "commission_culturelle_adjoint",
    label: "Adjoint/e Culturelle",
  },

  {
    value: "charge_relations_exterieures",
    label: "Chargé/e des relations extérieures",
  },
  {
    value: "relations_exterieures_adjoint",
    label: "Adjoint/e relations extérieures",
  },

  { value: "commission_pedagogique", label: "P. C. Pédagogique" },
  {
    value: "commission_pedagogique_adjoint",
    label: "Adjoint/e Pédagogique",
  },

  { value: "commission_feminine", label: "P. C. Féminine" },
  {
    value: "commission_feminine_adjointe_1",
    label: "Adjointe 1 Féminine",
  },
  {
    value: "commission_feminine_adjointe_2",
    label: "Adjointe 2 Féminine",
  },
] as const;

const BUREAU_POST_LABELS = Object.fromEntries(
  BUREAU_POSTS.map((post) => [post.value, post.label]),
) as Record<string, string>;

const steps = [
  {
    title: "Identité",
    subtitle: "Commençons par faire connaissance.",
    icon: UserRound,
  },
  {
    title: "Adresse e-mail",
    subtitle: "Quelle adresse utiliserons-nous pour vous contacter ?",
    icon: Mail,
  },
  {
    title: "Téléphone",
    subtitle: "Ajoutez votre numéro de téléphone.",
    icon: Phone,
  },
  {
    title: "Votre statut",
    subtitle: "Précisez votre statut au sein de la DETBN-UAM.",
    icon: GraduationCap,
  },
  {
    title: "Parcours",
    subtitle: "Quelques informations sur votre parcours.",
    icon: Building2,
  },
  {
    title: "Fonction au bureau",
    subtitle: "Indiquez si vous avez une fonction au bureau.",
    icon: ShieldCheck,
  },
  {
    title: "Sécurité",
    subtitle: "Choisissez un mot de passe sécurisé.",
    icon: LockKeyhole,
  },
  {
    title: "Vérification",
    subtitle: "Vérifiez vos informations avant de créer votre compte.",
    icon: ClipboardCheck,
  },
];

type FormValues = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  membershipKind: string;
  institution: string;
  originCity: string;
  isBureauMember: string;
  bureauPost: string;
  bureauPostLabel: string;
  bureauMandateStatus: string;
  password: string;
  confirmPassword: string;
};

const initialValues: FormValues = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  membershipKind: "membre",
  institution: "non_affecte",
  originCity: "",
  isBureauMember: "false",
  bureauPost: "",
  bureauPostLabel: "",
  bureauMandateStatus: "",
  password: "",
  confirmPassword: "",
};

function PasswordRule({
  ok,
  label,
}: {
  ok: boolean;
  label: string;
}) {
  return (
    <li
      className={`flex items-center gap-2 text-xs ${ok ? "text-emerald-700" : "text-[#64748B]"
        }`}
    >
      <span
        className={`flex h-4 w-4 items-center justify-center rounded-full ${ok
            ? "bg-emerald-100 text-emerald-700"
            : "bg-[#EEF3F0] text-[#94A3A0]"
          }`}
        aria-hidden="true"
      >
        {ok ? (
          <Check size={10} strokeWidth={3} />
        ) : (
          <X size={10} strokeWidth={2.5} />
        )}
      </span>

      <span>{label}</span>
    </li>
  );
}

export function RegisterForm() {
  const [state, formAction, pending] = useActionState(
    registerAction,
    initialState,
  );

  const [step, setStep] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [formValues, setFormValues] =
    useState<FormValues>(initialValues);

  const [stepError, setStepError] = useState("");

  const updateField = (
    field: keyof FormValues,
    value: string,
  ) => {
    setFormValues((current) => ({
      ...current,
      [field]: value,
    }));

    setStepError("");
  };

  const rules = useMemo(
    () => ({
      length: formValues.password.length >= 8,
      upper: /[A-Z]/.test(formValues.password),
      lower: /[a-z]/.test(formValues.password),
      digit: /[0-9]/.test(formValues.password),
    }),
    [formValues.password],
  );

  const isBureauMember = formValues.isBureauMember === "true";

  const progress = ((step + 1) / steps.length) * 100;

  const CurrentIcon = steps[step].icon;

  const serverFieldErrors = state.fieldErrors;

  const fieldError = (field: keyof FormValues) =>
    serverFieldErrors?.[field]?.[0];

  const validateStep = () => {
    setStepError("");

    if (step === 0) {
      if (!formValues.firstName.trim()) {
        setStepError("Veuillez renseigner votre prénom.");
        return false;
      }

      if (!formValues.lastName.trim()) {
        setStepError("Veuillez renseigner votre nom.");
        return false;
      }
    }

    if (step === 1) {
      const email = formValues.email.trim();

      if (!email) {
        setStepError("Veuillez renseigner votre adresse e-mail.");
        return false;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setStepError("Veuillez saisir une adresse e-mail valide.");
        return false;
      }
    }

    if (step === 2) {
      if (!formValues.phone.trim()) {
        setStepError("Veuillez renseigner votre numéro de téléphone.");
        return false;
      }
    }

    if (step === 4) {
      if (!formValues.originCity.trim()) {
        setStepError("Veuillez renseigner votre ville d'origine.");
        return false;
      }
    }

    if (step === 5 && isBureauMember) {
      if (!formValues.bureauPost) {
        setStepError("Veuillez sélectionner votre fonction.");
        return false;
      }

      if (
        formValues.bureauPost === "autre" &&
        !formValues.bureauPostLabel.trim()
      ) {
        setStepError("Veuillez préciser votre fonction.");
        return false;
      }

      if (!formValues.bureauMandateStatus) {
        setStepError(
          "Veuillez préciser la situation de votre mandat.",
        );
        return false;
      }
    }

    if (step === 6) {
      if (
        !rules.length ||
        !rules.upper ||
        !rules.lower ||
        !rules.digit
      ) {
        setStepError(
          "Votre mot de passe ne respecte pas encore tous les critères.",
        );
        return false;
      }

      if (formValues.password !== formValues.confirmPassword) {
        setStepError(
          "Les deux mots de passe ne correspondent pas.",
        );
        return false;
      }
    }

    return true;
  };

  const nextStep = () => {
    if (!validateStep()) return;

    setStep((current) =>
      Math.min(current + 1, steps.length - 1),
    );

    setStepError("");
  };

  const previousStep = () => {
    setStep((current) => Math.max(current - 1, 0));
    setStepError("");
  };

  return (
    <form
      action={formAction}
      className="space-y-6"
      noValidate
    >
      {/* Transmission de toutes les valeurs à l'action serveur */}

      {Object.entries(formValues).map(([name, value]) => (
        <input
          key={name}
          type="hidden"
          name={name}
          value={value}
        />
      ))}

      {/* Progression */}

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-[#064E3B]">
            Étape {step + 1} sur {steps.length}
          </span>

          <span className="text-xs font-medium text-[#64748B]">
            {Math.round(progress)} %
          </span>
        </div>

        <div className="h-2 overflow-hidden rounded-full bg-[#E8F1EB]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#047857] to-[#10B981] transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex justify-between gap-1">
          {steps.map((item, index) => (
            <div
              key={item.title}
              className={`h-1 flex-1 rounded-full transition-all duration-300 ${index <= step ? "bg-[#059669]" : "bg-[#E8F1EB]"
                }`}
            />
          ))}
        </div>
      </div>

      {/* Contenu de l'étape */}

      <div
        key={step}
        className="animate-in fade-in slide-in-from-right-3 duration-300"
      >
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-[#047857]">
            <CurrentIcon size={23} />
          </div>

          <div>
            <h2 className="text-xl font-bold text-[#064E3B]">
              {steps[step].title}
            </h2>

            <p className="mt-1 text-sm text-[#64748B]">
              {steps[step].subtitle}
            </p>
          </div>
        </div>

        {/* Erreurs */}

        {stepError && (
          <div
            role="alert"
            aria-live="assertive"
            className="mb-5"
          >
            <Alert tone="error">{stepError}</Alert>
          </div>
        )}

        {state.status === "error" && state.message && (
          <div
            role="alert"
            aria-live="assertive"
            className="mb-5"
          >
            <Alert tone="error">{state.message}</Alert>
          </div>
        )}

        {/* ÉTAPE 1 : IDENTITÉ */}

        {step === 0 && (
          <div className="space-y-5">
            <Input
              label="Prénom"
              type="text"
              autoComplete="given-name"
              placeholder="Ex. : Sadibou"
              value={formValues.firstName}
              onChange={(e) =>
                updateField("firstName", e.target.value)
              }
              error={fieldError("firstName")}
            />

            <Input
              label="Nom"
              type="text"
              autoComplete="family-name"
              placeholder="Ex. : Seck"
              value={formValues.lastName}
              onChange={(e) =>
                updateField("lastName", e.target.value)
              }
              error={fieldError("lastName")}
            />
          </div>
        )}

        {/* ÉTAPE 2 : EMAIL */}

        {step === 1 && (
          <div className="space-y-3">
            <Input
              label="Adresse e-mail"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="vous@exemple.com"
              value={formValues.email}
              onChange={(e) =>
                updateField("email", e.target.value)
              }
              error={fieldError("email")}
            />

            <p className="text-xs leading-5 text-[#64748B]">
              Utilisez une adresse e-mail valide à laquelle vous
              avez accès.
            </p>
          </div>
        )}

        {/* ÉTAPE 3 : TÉLÉPHONE */}

        {step === 2 && (
          <Input
            label="Numéro de téléphone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            placeholder="Ex. : +221 77 000 00 00"
            value={formValues.phone}
            onChange={(e) =>
              updateField("phone", e.target.value)
            }
            error={fieldError("phone")}
          />
        )}

        {/* ÉTAPE 4 : STATUT */}

        {step === 3 && (
          <div>
            <label
              htmlFor="membershipKind"
              className={labelClassName}
            >
              Quel est votre statut au sein de la DETBN-UAM ?
            </label>

            <select
              id="membershipKind"
              value={formValues.membershipKind}
              onChange={(e) =>
                updateField("membershipKind", e.target.value)
              }
              className={selectClassName}
            >
              <option value="membre">Membre</option>
              <option value="ancien">Ancien membre</option>
              <option value="nouveau_bachelier">
                Nouveau bachelier
              </option>
            </select>

            {fieldError("membershipKind") && (
              <p className={errorClassName}>
                {fieldError("membershipKind")}
              </p>
            )}
          </div>
        )}

        {/* ÉTAPE 5 : PARCOURS */}

        {step === 4 && (
          <div className="space-y-5">
            <div>
              <label
                htmlFor="institution"
                className={labelClassName}
              >
                Dans quel établissement étudiez-vous ?
              </label>

              <select
                id="institution"
                value={formValues.institution}
                onChange={(e) =>
                  updateField("institution", e.target.value)
                }
                className={selectClassName}
              >
                <option value="non_affecte">
                  Pas encore affecté
                </option>
                <option value="ufr">UFR</option>
                <option value="polytech">
                  Polytech Diamniadio
                </option>
                <option value="autre">
                  Autre établissement
                </option>
              </select>

              {fieldError("institution") && (
                <p className={errorClassName}>
                  {fieldError("institution")}
                </p>
              )}
            </div>

            <Input
              label="Ville d'origine"
              type="text"
              placeholder="Ex. : Ziguinchor, Dakar, Matam..."
              autoComplete="address-level2"
              value={formValues.originCity}
              onChange={(e) =>
                updateField("originCity", e.target.value)
              }
              error={fieldError("originCity")}
            />
          </div>
        )}

        {/* ÉTAPE 6 : BUREAU */}

        {step === 5 && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-[#DCE8E1] bg-[#F8FCF9] p-4 sm:p-5">
              <h3 className="text-sm font-semibold text-[#064E3B]">
                Fonction au bureau
              </h3>

              <p className="mt-1 text-xs leading-5 text-[#64748B]">
                Indiquez si vous occupez ou avez déjà occupé une
                fonction au bureau.
              </p>

              <div className="mt-4">
                <label
                  htmlFor="isBureauMember"
                  className={labelClassName}
                >
                  Êtes-vous membre ou ancien membre du bureau ?
                </label>

                <select
                  id="isBureauMember"
                  value={formValues.isBureauMember}
                  onChange={(e) => {
                    const value = e.target.value;

                    if (value === "false") {
                      setFormValues((current) => ({
                        ...current,
                        isBureauMember: "false",
                        bureauPost: "",
                        bureauPostLabel: "",
                        bureauMandateStatus: "",
                      }));

                      setStepError("");
                    } else {
                      updateField("isBureauMember", value);
                    }
                  }}
                  className={selectClassName}
                >
                  <option value="false">Non</option>
                  <option value="true">Oui</option>
                </select>
              </div>

              {isBureauMember && (
                <div className="mt-5 space-y-4 border-t border-[#DCE8E1] pt-5">
                  <div>
                    <label
                      htmlFor="bureauPost"
                      className={labelClassName}
                    >
                      Quel poste avez-vous occupé ?
                    </label>

                    <select
                      id="bureauPost"
                      value={formValues.bureauPost}
                      onChange={(e) => {
                        const value = e.target.value;

                        setFormValues((current) => ({
                          ...current,
                          bureauPost: value,
                          bureauPostLabel: "",
                        }));

                        setStepError("");
                      }}
                      className={selectClassName}
                    >
                      <option value="">
                        Sélectionnez votre poste
                      </option>

                      {BUREAU_POSTS.map((post) => (
                        <option
                          key={post.value}
                          value={post.value}
                        >
                          {post.label}
                        </option>
                      ))}
                    </select>

                    {fieldError("bureauPost") && (
                      <p className={errorClassName}>
                        {fieldError("bureauPost")}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="bureauMandateStatus"
                      className={labelClassName}
                    >
                      Quelle est la situation de votre mandat ?
                    </label>

                    <select
                      id="bureauMandateStatus"
                      value={formValues.bureauMandateStatus}
                      onChange={(e) =>
                        updateField(
                          "bureauMandateStatus",
                          e.target.value,
                        )
                      }
                      className={selectClassName}
                    >
                      <option value="">
                        Sélectionnez une situation
                      </option>
                      <option value="actuel">Mandat actuel</option>
                      <option value="ancien">Ancien mandat</option>
                    </select>

                    {fieldError("bureauMandateStatus") && (
                      <p className={errorClassName}>
                        {fieldError("bureauMandateStatus")}
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl bg-emerald-50 p-3">
                    <p className="text-xs leading-5 text-emerald-800">
                      Votre déclaration sera soumise à un
                      administrateur. Votre fonction ne sera
                      officiellement affichée dans l'annuaire
                      du bureau qu'après validation.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ÉTAPE 7 : MOT DE PASSE */}

        {step === 6 && (
          <div className="space-y-5">
            <div className="space-y-3">
              <Input
                label="Mot de passe"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Créez un mot de passe"
                value={formValues.password}
                onChange={(e) =>
                  updateField("password", e.target.value)
                }
                error={fieldError("password")}
                rightSlot={
                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword((value) => !value)
                    }
                    className="rounded-md p-1.5 text-[#64748B] transition hover:bg-emerald-50 hover:text-[#064E3B]"
                    aria-label={
                      showPassword
                        ? "Masquer le mot de passe"
                        : "Afficher le mot de passe"
                    }
                    aria-pressed={showPassword}
                  >
                    {showPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                }
              />

              <ul
                className="grid gap-2 sm:grid-cols-2"
                aria-label="Critères du mot de passe"
              >
                <PasswordRule
                  ok={rules.length}
                  label="Au moins 8 caractères"
                />

                <PasswordRule
                  ok={rules.upper}
                  label="Une lettre majuscule"
                />

                <PasswordRule
                  ok={rules.lower}
                  label="Une lettre minuscule"
                />

                <PasswordRule
                  ok={rules.digit}
                  label="Un chiffre"
                />
              </ul>
            </div>

            <Input
              label="Confirmer le mot de passe"
              type={showConfirm ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Répétez le mot de passe"
              value={formValues.confirmPassword}
              onChange={(e) =>
                updateField("confirmPassword", e.target.value)
              }
              error={fieldError("confirmPassword")}
              rightSlot={
                <button
                  type="button"
                  onClick={() =>
                    setShowConfirm((value) => !value)
                  }
                  className="rounded-md p-1.5 text-[#64748B] transition hover:bg-emerald-50 hover:text-[#064E3B]"
                  aria-label={
                    showConfirm
                      ? "Masquer la confirmation"
                      : "Afficher la confirmation"
                  }
                  aria-pressed={showConfirm}
                >
                  {showConfirm ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              }
            />
          </div>
        )}

        {/* ÉTAPE 8 : RÉCAPITULATIF */}

        {step === 7 && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#DCE8E1] bg-[#F8FCF9] p-4">
              <h3 className="mb-4 text-sm font-bold text-[#064E3B]">
                Informations personnelles
              </h3>

              <div className="space-y-3 text-sm">
                <ReviewRow
                  label="Prénom et nom"
                  value={`${formValues.firstName} ${formValues.lastName}`}
                />

                <ReviewRow
                  label="E-mail"
                  value={formValues.email}
                />

                <ReviewRow
                  label="Téléphone"
                  value={formValues.phone}
                />

                <ReviewRow
                  label="Statut"
                  value={
                    formValues.membershipKind === "membre"
                      ? "Membre"
                      : formValues.membershipKind === "ancien"
                        ? "Ancien membre"
                        : "Nouveau bachelier"
                  }
                />

                <ReviewRow
                  label="Établissement"
                  value={
                    formValues.institution === "polytech"
                      ? "Polytech Diamniadio"
                      : formValues.institution === "ufr"
                        ? "UFR"
                        : formValues.institution === "autre"
                          ? "Autre établissement"
                          : "Pas encore affecté"
                  }
                />

                <ReviewRow
                  label="Ville d'origine"
                  value={formValues.originCity}
                />

                <ReviewRow
                  label="Membre du bureau"
                  value={isBureauMember ? "Oui" : "Non"}
                />

                {isBureauMember && (
                  <>
                    <ReviewRow
                      label="Fonction"
                      value={
                        BUREAU_POST_LABELS[formValues.bureauPost] ??
                        formValues.bureauPostLabel
                      }
                    />

                    <ReviewRow
                      label="Mandat"
                      value={
                        formValues.bureauMandateStatus === "actuel"
                          ? "Mandat actuel"
                          : "Ancien mandat"
                      }
                    />
                  </>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
              <div className="flex items-start gap-3">
                <ShieldCheck
                  size={20}
                  className="mt-0.5 shrink-0 text-emerald-700"
                />

                <p className="text-xs leading-5 text-emerald-800">
                  En créant votre compte, vous acceptez de respecter
                  les règles d'utilisation de la plateforme DETBN-UAM.
                  Vos informations personnelles restent protégées.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Navigation */}

      <div className="flex gap-3 border-t border-[#E8F1EB] pt-5">
        {step > 0 && (
          <button
            type="button"
            onClick={previousStep}
            disabled={pending}
            className={`${navigationButtonClass} border border-[#DCE8E1] bg-white text-[#183B2D] hover:bg-[#F0F7F2]`}
          >
            <ArrowLeft size={17} />
            Précédent
          </button>
        )}

        {step < steps.length - 1 ? (
          <button
            type="button"
            onClick={nextStep}
            disabled={pending}
            className={`${navigationButtonClass} bg-gradient-to-r from-[#047857] to-[#059669] text-white shadow-md shadow-emerald-900/10 hover:from-[#065F46] hover:to-[#047857]`}
          >
            Suivant
            <ArrowRight size={18} />
          </button>
        ) : (
          <button
            type="submit"
            disabled={pending}
            className={`${navigationButtonClass} bg-gradient-to-r from-[#047857] to-[#059669] text-white shadow-md shadow-emerald-900/10 hover:from-[#065F46] hover:to-[#047857]`}
          >
            {pending ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                Création du compte...
              </>
            ) : (
              <>
                Créer mon compte
                <Check size={18} />
              </>
            )}
          </button>
        )}
      </div>

      {/* Connexion */}

      <p className="text-center text-sm text-[#64748B]">
        Déjà membre ?{" "}
        <Link
          href="/connexion"
          className="font-semibold text-[#064E3B] underline-offset-4 transition hover:text-[#059669] hover:underline"
        >
          Se connecter
        </Link>
      </p>
    </form>
  );
}

function ReviewRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[#E5EEE8] pb-2 last:border-0 last:pb-0">
      <span className="text-[#64748B]">{label}</span>

      <span className="text-right font-medium capitalize text-[#183B2D]">
        {value || "Non renseigné"}
      </span>
    </div>
  );
}
