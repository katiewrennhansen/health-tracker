import { useSignUp } from "@clerk/react";
import {
  type SignUpNameValues,
  signUpNameSchema,
} from "@health-tracker/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import { Button, Card, FormTextField, toast } from "@/ui";
import { showClerkFormErrors } from "@/utils/clerkFormErrors";
import { goToAppAfterSignIn } from "@/utils/goToAppAfterSignIn";

/**
 * After signing up with Google, when Clerk still needs something Google didn't give it (here, the
 * name), the Google callback sends the user here to fill it in and finish.
 */
export function SignUpContinue() {
  const { signUp, fetchStatus } = useSignUp();
  const navigate = useNavigate();
  const isBusy = fetchStatus === "fetching";

  const { control, handleSubmit, setError } = useForm<SignUpNameValues>({
    resolver: zodResolver(signUpNameSchema),
    defaultValues: { firstName: "", lastName: "" },
  });

  const submit = async (values: SignUpNameValues) => {
    const { error } = await signUp.update(values);
    if (error) {
      showClerkFormErrors(
        error,
        setError,
        { first_name: "firstName", last_name: "lastName" },
        "Couldn't save your name. Please try again.",
      );
      return;
    }
    if (signUp.status !== "complete") {
      toast.danger("Something is still missing. Please start again.");
      return;
    }
    const { error: finishError } = await signUp.finalize({
      navigate: goToAppAfterSignIn(navigate),
    });
    if (finishError) {
      toast.danger("Couldn't finish signing you in. Please try again.");
    }
  };

  // Reached without a sign-up in progress (e.g. a refresh after it finished): start again.
  if (signUp.status !== "missing_requirements") {
    return (
      <Card title="Nothing to finish">
        <p className="text-sm text-muted">
          There's no sign-up in progress.{" "}
          <Link to="/sign-up" className="text-accent hover:underline">
            Create an account
          </Link>{" "}
          or{" "}
          <Link to="/sign-in" className="text-accent hover:underline">
            sign in
          </Link>
          .
        </p>
      </Card>
    );
  }

  return (
    <Card title="Almost there">
      <form
        className="flex flex-col gap-4"
        noValidate
        onSubmit={handleSubmit(submit)}
      >
        <p className="text-sm text-muted">
          Tell us your name to finish creating your account.
        </p>
        <FormTextField
          control={control}
          name="firstName"
          label="First name"
          autoComplete="given-name"
        />
        <FormTextField
          control={control}
          name="lastName"
          label="Last name"
          autoComplete="family-name"
        />
        <Button type="submit" isDisabled={isBusy} isLoading={isBusy}>
          Finish
        </Button>
      </form>
    </Card>
  );
}
