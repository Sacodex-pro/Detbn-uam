import { z } from "zod";

const passwordSchema = z
  .string()
  .min(8, "Le mot de passe doit contenir au moins 8 caractères.")
  .regex(/[A-Z]/, "Le mot de passe doit contenir au moins une majuscule.")
  .regex(/[a-z]/, "Le mot de passe doit contenir au moins une minuscule.")
  .regex(/[0-9]/, "Le mot de passe doit contenir au moins un chiffre.");

export const registerSchema = z
  .object({
    firstName: z
      .string()
      .trim()
      .min(2, "Le prénom doit contenir au moins 2 caractères.")
      .max(80, "Le prénom est trop long."),

    lastName: z
      .string()
      .trim()
      .min(2, "Le nom doit contenir au moins 2 caractères.")
      .max(80, "Le nom est trop long."),

    email: z
      .string()
      .trim()
      .email("Adresse e-mail invalide.")
      .max(255),

    phone: z
      .string()
      .trim()
      .min(6, "Le numéro de téléphone est invalide.")
      .max(30, "Le numéro de téléphone est trop long.")
      .regex(
        /^[0-9+().\-\s]+$/,
        "Le numéro de téléphone contient des caractères invalides.",
      ),

    membershipKind: z.enum([
      "membre",
      "ancien",
      "nouveau_bachelier",
    ]),

    institution: z.enum(
      [
        "ufr",
        "polytech",
        "autre",
        "non_affecte",
      ],
      {
        message: "Veuillez sélectionner votre établissement.",
      },
    ),

    originCity: z
      .string()
      .trim()
      .min(2, "Veuillez indiquer votre ville d'origine.")
      .max(120, "Le nom de la ville est trop long."),

    isBureauMember: z.enum(["true", "false"]),

    bureauPost: z.enum([
      "",
      "president",
      "vice_president",
      "secretaire",
      "secretaire_adjoint",
      "tresorier",
      "tresorier_adjoint",

      "pcs",
      "pcs_adjoint",

      "charge_organisation",
      "organisation_adjoint_1",
      "organisation_adjoint_2",

      "charge_communication",
      "charge_communication_adjoint",

      "commissaire_comptes",
      "commissaire_comptes_adjoint",

      "commission_culturelle",
      "commission_culturelle_adjoint",

      "charge_relations_exterieures",
      "relations_exterieures_adjoint",

      "commission_pedagogique",
      "commission_pedagogique_adjoint",

      "commission_feminine",
      "commission_feminine_adjointe_1",
      "commission_feminine_adjointe_2",

      "autre",
    ]),

    bureauPostLabel: z
      .string()
      .trim()
      .max(120, "Le nom du poste est trop long.")
      .optional()
      .default(""),

    bureauMandateStatus: z.enum([
      "",
      "actuel",
      "ancien",
    ]),

    password: passwordSchema,

    confirmPassword: z.string(),
  })
  .superRefine((data, ctx) => {
    if (data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: "custom",
        message: "Les mots de passe ne correspondent pas.",
        path: ["confirmPassword"],
      });
    }

    if (data.isBureauMember === "true") {
      if (!data.bureauPost) {
        ctx.addIssue({
          code: "custom",
          message: "Veuillez sélectionner votre poste au bureau.",
          path: ["bureauPost"],
        });
      }

      if (!data.bureauMandateStatus) {
        ctx.addIssue({
          code: "custom",
          message: "Veuillez préciser le type de mandat.",
          path: ["bureauMandateStatus"],
        });
      }

      if (
        data.bureauPost === "autre" &&
        (!data.bureauPostLabel || data.bureauPostLabel.length < 2)
      ) {
        ctx.addIssue({
          code: "custom",
          message: "Veuillez préciser le nom du poste.",
          path: ["bureauPostLabel"],
        });
      }
    }
  });

export const loginSchema = z.object({
  email: z.string().trim().email("Adresse e-mail invalide."),
  password: z.string().min(1, "Le mot de passe est requis."),
  next: z.string().optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Adresse e-mail invalide."),
});

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Les mots de passe ne correspondent pas.",
    path: ["confirmPassword"],
  });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;