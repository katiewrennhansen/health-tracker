import { useSignIn } from "@clerk/react";
import {
  type CodeValues,
  type ForgotPasswordValues,
  type NewPasswordValues,
  codeSchema,
  forgotPasswordSchema,
  newPasswordSchema,
} from "@health-tracker/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import { Button, Card, FormTextField, toast } from "@/ui";
import { showClerkFormErrors } from "@/utils/clerkFormErrors";
import { goToAppAfterSignIn } from "@/utils/goToAppAfterSignIn";

/**
 * "Forgot password": Clerk emails a code to the account's address; with it, the user sets a new
 * password and is signed in (signing out any other devices).
 */
export function ForgotPassword() {
  const { signIn, fetchStatus } = useSignIn();
  const navigate = useNavigate();
  const [step, setStep] = useState<"email" | "code" | "password">("email");
  const isBusy = fetchStatus === "fetching";

  const emailForm = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });
  const codeForm = useForm<CodeValues>({
    resolver: zodResolver(codeSchema),
    defaultValues: { code: "" },
  });
  const passwordForm = useForm<NewPasswordValues>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const sendCode = async ({ email }: ForgotPasswordValues) => {
    const { error } = await signIn.create({ identifier: email });
    if (error) {
      showClerkFormErrors(
        error,
        emailForm.setError,
        { identifier: "email" },
        "Couldn't find that account. Please try again.",
      );
      return;
    }
    const { error: sendError } = await signIn.resetPasswordEmailCode.sendCode();
    if (sendError) {
      toast.danger("Couldn't send a reset code. Please try again.");
      return;
    }
    setStep("code");
  };

  const verifyCode = async ({ code }: CodeValues) => {
    const { error } = await signIn.resetPasswordEmailCode.verifyCode({ code });
    if (error) {
      showClerkFormErrors(
        error,
        codeForm.setError,
        { code: "code" },
        "Couldn't check that code. Please try again.",
      );
      return;
    }
    setStep("password");
  };

  const setPassword = async ({ password }: NewPasswordValues) => {
    const { error } = await signIn.resetPasswordEmailCode.submitPassword({
      password,
      signOutOfOtherSessions: true,
    });
    if (error) {
      showClerkFormErrors(
        error,
        passwordForm.setError,
        { password: "password" },
        "Couldn't set that password. Please try again.",
      );
      return;
    }
    if (signIn.status !== "complete") {
      toast.danger(
        "Couldn't finish resetting your password. Please try again.",
      );
      return;
    }
    const { error: finishError } = await signIn.finalize({
      navigate: goToAppAfterSignIn(navigate),
    });
    if (finishError) {
      toast.danger("Couldn't finish signing you in. Please try again.");
    }
  };

  return (
    <Card title="Reset your password">
      <div className="flex flex-col gap-4">
        {step === "email" && (
          <form
            className="flex flex-col gap-4"
            noValidate
            onSubmit={emailForm.handleSubmit(sendCode)}
          >
            <p className="text-sm text-muted">
              Enter your account's email and we'll send you a code to reset your
              password.
            </p>
            <FormTextField
              control={emailForm.control}
              name="email"
              label="Email"
              type="email"
              autoComplete="email"
            />
            <Button type="submit" isDisabled={isBusy} isLoading={isBusy}>
              Send code
            </Button>
          </form>
        )}

        {step === "code" && (
          <form
            className="flex flex-col gap-4"
            noValidate
            onSubmit={codeForm.handleSubmit(verifyCode)}
          >
            <p className="text-sm text-muted">
              We emailed a code to {emailForm.getValues("email")}.
            </p>
            <FormTextField
              control={codeForm.control}
              name="code"
              label="Code"
              autoComplete="one-time-code"
            />
            <Button type="submit" isDisabled={isBusy} isLoading={isBusy}>
              Continue
            </Button>
          </form>
        )}

        {step === "password" && (
          <form
            className="flex flex-col gap-4"
            noValidate
            onSubmit={passwordForm.handleSubmit(setPassword)}
          >
            <FormTextField
              control={passwordForm.control}
              name="password"
              label="New password"
              type="password"
              autoComplete="new-password"
            />
            <FormTextField
              control={passwordForm.control}
              name="confirmPassword"
              label="Confirm new password"
              type="password"
              autoComplete="new-password"
            />
            <Button type="submit" isDisabled={isBusy} isLoading={isBusy}>
              Set password and sign in
            </Button>
          </form>
        )}

        <Link
          to="/sign-in"
          className="text-center text-sm text-accent hover:underline"
        >
          Back to sign in
        </Link>
      </div>
    </Card>
  );
}
