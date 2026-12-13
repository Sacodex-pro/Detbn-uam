import { z } from "zod";

export const profileSchema = z.object({
  first_name: z.string().trim().min(2).max(80),
  last_name: z.string().trim().min(2).max(80),
  phone: z.string().trim().max(30).nullable(),
  avatar_url: z.string().url().nullable().or(z.literal("")),
  private_description: z.string().max(1000).nullable(),
});

export type ProfileInput = z.infer<typeof profileSchema>;
