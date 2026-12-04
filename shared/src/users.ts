import { z } from "zod";

/**
 * The user's name. It lives in Clerk only (the browser reads and saves it with Clerk's `user`), so
 * it's not part of the profile we store.
 */
const nameFields = {
  firstName: z
    .string()
    .trim()
    .min(1, "Enter your first name")
    .max(100, "Keep your first name under 100 characters"),
  lastName: z
    .string()
    .trim()
    .min(1, "Enter your last name")
    .max(100, "Keep your last name under 100 characters"),
};

/**
 * Body for PUT /api/users: the profile we store, all optional and `null` until the user fills it
 * in. The name and email aren't part of it: they live in Clerk.
 */
export const userInputSchema = z.strictObject({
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

/** A stored profile, as returned by the API. */
export const userSchema = userInputSchema.extend({
  id: userIdSchema,
  createdAt: z.iso.datetime({ offset: true }),
  updatedAt: z.iso.datetime({ offset: true }),
});

/** The Account page's "Your details" form: the name (saved to Clerk) plus the profile (saved here). */
export const accountDetailsSchema = userInputSchema.extend(nameFields);

export type UserInput = z.infer<typeof userInputSchema>;
export type AccountDetails = z.infer<typeof accountDetailsSchema>;
export type User = z.infer<typeof userSchema>;

/** The account page's "change email" form: the new address Clerk will send a code to. */
export const emailChangeSchema = z.strictObject({
  email: z.email("Enter a valid email address"),
});

/** The code Clerk emailed to the new address. */
export const emailCodeSchema = z.strictObject({
  code: z.string().trim().min(1, "Enter the code from the email"),
});

/**
 * The account page's password form. Clerk checks the current password and its own password rules;
 * this only catches what can be checked before asking it. `currentPassword` is empty for someone
 * who signed up without a password (e.g. with Google) and is setting one for the first time.
 */
export const passwordChangeSchema = z
  .strictObject({
    currentPassword: z.string(),
    newPassword: z.string().min(8, "Use at least 8 characters"),
    confirmPassword: z.string(),
    signOutOfOtherSessions: z.boolean(),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    message: "The passwords don't match",
    path: ["confirmPassword"],
  });

export type EmailChange = z.infer<typeof emailChangeSchema>;
export type EmailCode = z.infer<typeof emailCodeSchema>;
export type PasswordChange = z.infer<typeof passwordChangeSchema>;

/** DELETE /api/users response once the account and all its data are gone. */
export const accountDeletedSchema = z.strictObject({
  deleted: z.literal(true),
});
