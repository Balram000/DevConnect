import { z } from "zod";

export const createProfileSchema = z.object({
  bio: z
    .string()
    .max(500, "Bio must be at most 500 characters")
    .optional(),

  skills: z
    .array(z.string())
    .optional(),

  avatar: z
    .string()
    .url("Avatar must be a valid URL")
    .optional()
    .or(z.literal("")),

  github: z
    .string()
    .url("GitHub must be a valid URL")
    .optional()
    .or(z.literal("")),

  portfolio: z
    .string()
    .url("Portfolio must be a valid URL")
    .optional()
    .or(z.literal("")),

  location: z
    .string()
    .optional(),

  experience: z
    .enum([
      "Beginner",
      "Intermediate",
      "Advanced"
    ])
    .optional(),
});