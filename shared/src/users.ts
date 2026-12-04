import { z } from "zod";
/**
 * Body for PUT /api/users: the whole profile. Everything but the name is optional and stays `null`
 * until the user fills it in.
 */
export const userInputSchema = z.strictObject({
  firstName: z
    .string()
    .trim()
    .min(1, "Enter your name")
    .max(100, "Keep your name under 100 characters"),
  /** The user's last name. */
  lastName: z
    .string()
    .trim()
    .min(1, "Enter your last name")
    .max(100, "Keep your last name under 100 characters"),
  /** The user's email address. */
  email: z.string().email("Enter a valid email address").nullable(),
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
  /** Where the user lives; each part is optional (send `null`, not an empty string). */
  city: z
    .string()
    .trim()
    .min(1, "Leave the city empty or enter one")
    .max(100, "Keep your city under 100 characters")
    .nullable(),
  state: z
    .string()
    .trim()
    .min(1, "Leave the state empty or enter one")
    .max(100, "Keep your state under 100 characters")
    .nullable(),
  country: z
    .string()
    .trim()
    .min(1, "Leave the country empty or enter one")
    .max(100, "Keep your country under 100 characters")
    .nullable(),
});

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
export type User = z.infer<typeof userSchema>;
