import { useSignUp } from "@clerk/react";
import {
  type CodeValues,
  type SignUpValues,
  codeSchema,
  signUpSchema,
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
 * Create an account with name, email and password, then confirm the email with the code Clerk
 * sends. Or sign up with Google.
 */
export function SignUp() {
  const { signUp, fetchStatus } = useSignUp();
  const navigate = useNavigate();
  const [step, setStep] = useState<"details" | "verify">("details");
  const isBusy = fetchStatus === "fetching";

  const details = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { firstName: "", lastName: "", email: "", password: "" },
  });
  const codeForm = useForm<CodeValues>({
    resolver: zodResolver(codeSchema),
    defaultValues: { code: "" },
  });

  const submitDetails = async ({
    firstName,
    lastName,
    email,
    password,
  }: SignUpValues) => {
    const { error } = await signUp.password({
      emailAddress: email,
      password,
      firstName,
      lastName,
    });
    if (error) {
      showClerkFormErrors(
        error,
        details.setError,
        {
          email_address: "email",
          password: "password",
          first_name: "firstName",
          last_name: "lastName",
        },
        "Couldn't create your account. Please try again.",
      );
      return;
    }
    const { error: sendError } = await signUp.verifications.sendEmailCode();
    if (sendError) {
      toast.danger("Couldn't send a code to your email. Please try again.");
      return;
    }
    setStep("verify");
  };

  const verify = async ({ code }: CodeValues) => {
    const { error } = await signUp.verifications.verifyEmailCode({ code });
    if (error) {
      showClerkFormErrors(
        error,
        codeForm.setError,
        { code: "code" },
        "Couldn't check that code. Please try again.",
      );
      return;
    }
    if (signUp.status !== "complete") {
      toast.danger("Couldn't finish creating your account. Please try again.");
      return;
    }
    const { error: finishError } = await signUp.finalize({
      navigate: goToAppAfterSignIn(navigate),
    });
    if (finishError) {
      toast.danger("Couldn't finish signing you in. Please try again.");
    }
  };

  const continueWithGoogle = async () => {
    const { error } = await signUp.sso({
      strategy: "oauth_google",
      redirectCallbackUrl: "/sso-callback",
      redirectUrl: "/dashboard",
    });
    if (error) toast.danger("Couldn't continue with Google. Please try again.");
  };

  if (step === "verify") {
    return (
      <Card title="Check your email">
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={codeForm.handleSubmit(verify)}
        >
          <p className="text-sm text-muted">
            We emailed a code to {details.getValues("email")}. Enter it to
            finish creating your account.
          </p>
          <FormTextField
            control={codeForm.control}
            name="code"
            label="Code"
            autoComplete="one-time-code"
          />
          <Button type="submit" isDisabled={isBusy} isLoading={isBusy}>
            Verify and continue
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onPress={() => void signUp.verifications.sendEmailCode()}
          >
            Send a new code
          </Button>
        </form>
      </Card>
    );
  }

  return (
    <Card title="Create your Kinevo account">
      <div className="flex flex-col gap-4">
        <GoogleButton
          onPress={() => void continueWithGoogle()}
          isDisabled={isBusy}
        />
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={details.handleSubmit(submitDetails)}
        >
          <div className="flex flex-col gap-4 sm:flex-row">
            <FormTextField
              control={details.control}
              name="firstName"
              label="First name"
              autoComplete="given-name"
            />
            <FormTextField
              control={details.control}
              name="lastName"
              label="Last name"
              autoComplete="family-name"
            />
          </div>
          <FormTextField
            control={details.control}
            name="email"
            label="Email"
            type="email"
            autoComplete="email"
          />
          <FormTextField
            control={details.control}
            name="password"
            label="Password"
            type="password"
            autoComplete="new-password"
          />
          {/* Clerk's bot protection puts its CAPTCHA here, if the instance uses it. */}
          <div id="clerk-captcha" />
          <Button type="submit" isDisabled={isBusy} isLoading={isBusy}>
            Create account
          </Button>
        </form>
        <p className="text-center text-sm text-muted">
          Already have an account?{" "}
          <Link to="/sign-in" className="text-accent hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </Card>
  );
}
