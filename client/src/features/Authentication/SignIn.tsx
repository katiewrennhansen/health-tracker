import { useSignIn } from "@clerk/react";
import {
  type CodeValues,
  type SignInValues,
  codeSchema,
  signInSchema,
} from "@health-tracker/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import { GoogleButton } from "@/features/Authentication/GoogleButton";
import { Button, Card, FormTextField, toast } from "@/ui";
import { showClerkFormErrors } from "@/utils/clerkFormErrors";
import { goToAppAfterSignIn } from "@/utils/goToAppAfterSignIn";

/**
 * Sign in with email and password, or with Google. On a device Clerk doesn't recognise yet, it
 * emails a code to confirm it's really the user ("new device") before finishing.
 */
export function SignIn() {
  const { signIn, fetchStatus } = useSignIn();
  const navigate = useNavigate();
  const [step, setStep] = useState<"credentials" | "new-device">("credentials");
  const isBusy = fetchStatus === "fetching";

  const credentials = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });
  const deviceCode = useForm<CodeValues>({
    resolver: zodResolver(codeSchema),
    defaultValues: { code: "" },
  });

  const finish = async () => {
    const { error } = await signIn.finalize({
      navigate: goToAppAfterSignIn(navigate),
    });
    if (error)
      toast.danger("Couldn't finish signing you in. Please try again.");
  };

  /** Moves on from wherever the sign-in got to. */
  const continueSignIn = async () => {
    if (signIn.status === "complete") {
      await finish();
      return;
    }
    if (signIn.status === "needs_client_trust") {
      const { error } = await signIn.mfa.sendEmailCode();
      if (error) {
        toast.danger("Couldn't send a code to your email. Please try again.");
        return;
      }
      setStep("new-device");
      return;
    }
    if (signIn.status === "needs_second_factor") {
      toast.danger("Two-factor sign-in isn't supported here yet.");
      return;
    }
    toast.danger("Couldn't sign you in. Please try again.");
  };

  const submitCredentials = async ({ email, password }: SignInValues) => {
    const { error } = await signIn.password({ emailAddress: email, password });
    if (error) {
      showClerkFormErrors(
        error,
        credentials.setError,
        { identifier: "email", email_address: "email", password: "password" },
        "Couldn't sign you in. Please try again.",
      );
      return;
    }
    await continueSignIn();
  };

  const submitDeviceCode = async ({ code }: CodeValues) => {
    const { error } = await signIn.mfa.verifyEmailCode({ code });
    if (error) {
      showClerkFormErrors(
        error,
        deviceCode.setError,
        { code: "code" },
        "Couldn't check that code. Please try again.",
      );
      return;
    }
    await continueSignIn();
  };

  const startOver = async () => {
    await signIn.reset();
    deviceCode.reset();
    setStep("credentials");
  };

  const continueWithGoogle = async () => {
    const { error } = await signIn.sso({
      strategy: "oauth_google",
      // Clerk sends the user back here to finish; the callback then goes on to the app.
      redirectCallbackUrl: "/sso-callback",
      redirectUrl: "/dashboard",
    });
    if (error) toast.danger("Couldn't continue with Google. Please try again.");
  };

  if (step === "new-device") {
    return (
      <Card title="Check your email">
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={deviceCode.handleSubmit(submitDeviceCode)}
        >
          <p className="text-sm text-muted">
            You're signing in on a new device. We emailed you a code to confirm
            it's you.
          </p>
          <FormTextField
            control={deviceCode.control}
            name="code"
            label="Code"
            autoComplete="one-time-code"
          />
          <Button type="submit" isDisabled={isBusy} isLoading={isBusy}>
            Confirm and sign in
          </Button>
          <div className="flex justify-between text-sm">
            <Button
              variant="ghost"
              size="sm"
              onPress={() => void signIn.mfa.sendEmailCode()}
            >
              Send a new code
            </Button>
            <Button variant="ghost" size="sm" onPress={() => void startOver()}>
              Start over
            </Button>
          </div>
        </form>
      </Card>
    );
  }

  return (
    <Card title="Sign in to Kinevo">
      <div className="flex flex-col gap-4">
        <GoogleButton
          onPress={() => void continueWithGoogle()}
          isDisabled={isBusy}
        />
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={credentials.handleSubmit(submitCredentials)}
        >
          <FormTextField
            control={credentials.control}
            name="email"
            label="Email"
            type="email"
            autoComplete="email"
          />
          <FormTextField
            control={credentials.control}
            name="password"
            label="Password"
            type="password"
            autoComplete="current-password"
          />
          <Link
            to="/sign-in/forgot-password"
            className="self-end text-sm text-accent hover:underline"
          >
            Forgot password?
          </Link>
          <Button type="submit" isDisabled={isBusy} isLoading={isBusy}>
            Sign in
          </Button>
        </form>
        <p className="text-center text-sm text-muted">
          New to Kinevo?{" "}
          <Link to="/sign-up" className="text-accent hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </Card>
  );
}
