import { z } from "zod";

/**
 * The custom sign-in and sign-up forms. Clerk checks the real rules (whether the account exists,
 * the password policy, the codes); these only catch what can be checked before asking it.
 */

const emailField = z.email("Enter a valid email address");

/** Sign in with email and password. */
export const signInSchema = z.strictObject({
  email: emailField,
  password: z.string().min(1, "Enter your password"),
});

/** Create an account with name, email and password (Clerk then emails a code to verify it). */
export const signUpSchema = z.strictObject({
  firstName: z.string().trim().min(1, "Enter your first name").max(100),
  lastName: z.string().trim().min(1, "Enter your last name").max(100),
  email: emailField,
  password: z.string().min(8, "Use at least 8 characters"),
});

/** The name, when Google didn't give Clerk one at sign-up. */
export const signUpNameSchema = signUpSchema.pick({
  firstName: true,
  lastName: true,
});

/** A code Clerk emailed (to verify an email, a new device, or a password reset). */
export const codeSchema = z.strictObject({
  code: z.string().trim().min(1, "Enter the code from the email"),
});

/** "Forgot password": the account's email, to send a reset code to. */
export const forgotPasswordSchema = z.strictObject({ email: emailField });

/** The new password after a reset. */
export const newPasswordSchema = z
  .strictObject({
    password: z.string().min(8, "Use at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "The passwords don't match",
    path: ["confirmPassword"],
  });

export type SignInValues = z.infer<typeof signInSchema>;
export type SignUpValues = z.infer<typeof signUpSchema>;
export type SignUpNameValues = z.infer<typeof signUpNameSchema>;
export type CodeValues = z.infer<typeof codeSchema>;
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;
export type NewPasswordValues = z.infer<typeof newPasswordSchema>;
