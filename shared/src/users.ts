import { z } from "zod";
import { isNotEmpty } from "./common.ts";

/** The profile fields a user sends. Age, height and weight stay `null` until they fill them in. */
export const userInputSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(1, "Enter your name")
    .max(100, "Keep your name under 100 characters"),
  /** Age in whole years. */
  age: z
    .int({ error: "Age must be a whole number" })
    .min(13, "Age must be between 13 and 120")
    .max(120, "Age must be between 13 and 120")
    .nullable(),
  /** Height in centimetres. */
  heightCm: z
    .number()
    .min(50, "Height must be between 50 and 272 cm")
    .max(272, "Height must be between 50 and 272 cm")
    .nullable(),
  /** Weight in kilograms. */
  weightKg: z
    .number()
    .min(20, "Weight must be between 20 and 400 kg")
    .max(400, "Weight must be between 20 and 400 kg")
    .nullable(),
});

/** Body for PATCH /api/users/me: any of the input fields, at least one. */
export const userPatchSchema = userInputSchema
  .partial()
  .refine(isNotEmpty, { message: "Send at least one field to update" });

/**
 * A user's ID: their Clerk user ID (e.g. "user_2abc..."), the same value every other table stores
 * as `userId`. It always comes from the signed-in session, never from a request body.
 */
export const userIdSchema = z.string().min(1);

/** A stored user, as returned by the API. */
export const userSchema = userInputSchema.extend({
  id: userIdSchema,
  createdAt: z.iso.datetime({ offset: true }),
  updatedAt: z.iso.datetime({ offset: true }),
});

export type UserInput = z.infer<typeof userInputSchema>;
export type UserPatch = z.infer<typeof userPatchSchema>;
export type User = z.infer<typeof userSchema>;
