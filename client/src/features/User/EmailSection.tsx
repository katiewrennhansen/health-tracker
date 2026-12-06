import { useReverification, useUser as useClerkUser } from "@clerk/react";
import type { EmailAddressResource } from "@clerk/react/types";
import {
  type EmailChange,
  type EmailCode,
  emailChangeSchema,
  emailCodeSchema,
} from "@health-tracker/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { AccountCardHeader } from "@/features/User/AccountCardHeader";
import { Button, Card, FormTextField, toast } from "@/ui";
import { clerkErrorMessage } from "@/utils/clerkErrors";

/** Shows Clerk's explanation of a failed step as a toast (nothing if the user cancelled). */
const showError = (error: unknown, fallback: string) => {
  const message = clerkErrorMessage(error, fallback);
  if (message) toast.danger(message);
};

/**
 * The "Email" card: the sign-in email, with Edit opening Clerk's verified flow to change it: Clerk emails a code to the new address,
 * and only once it's entered does the new address replace the old one. Adding and removing an
 * address are sensitive, so Clerk may first ask the user to confirm it's them. The email lives only
 * in Clerk, so there's nothing else to update.
 */
export function EmailSection() {
  const { user } = useClerkUser();
  const [isChanging, setIsChanging] = useState(false);
  // The new address once a code has been sent to it.
  const [pending, setPending] = useState<EmailAddressResource>();

  const createEmail = useReverification((email: string) =>
    user?.createEmailAddress({ email }),
  );
  const makePrimary = useReverification((emailAddressId: string) =>
    user?.update({ primaryEmailAddressId: emailAddressId }),
  );
  const removeEmail = useReverification((address: EmailAddressResource) =>
    address.destroy(),
  );

  const emailForm = useForm<EmailChange>({
    resolver: zodResolver(emailChangeSchema),
    defaultValues: { email: "" },
  });
  const codeForm = useForm<EmailCode>({
    resolver: zodResolver(emailCodeSchema),
    defaultValues: { code: "" },
  });

  const close = () => {
    setIsChanging(false);
    setPending(undefined);
    emailForm.reset();
    codeForm.reset();
  };

  const sendCode = async ({ email }: EmailChange) => {
    try {
      const created = await createEmail(email);
      if (!created) return;
      await created.prepareVerification({ strategy: "email_code" });
      setPending(created);
    } catch (error) {
      showError(error, "Couldn't send a code to that email.");
    }
  };

  const verify = async ({ code }: EmailCode) => {
    if (!pending || !user) return;
    try {
      const verified = await pending.attemptVerification({ code });
      if (verified.verification.status !== "verified") {
        codeForm.setError("code", {
          message: "That code didn't work. Check it and try again.",
        });
        return;
      }
      const previous = user.primaryEmailAddress;
      await makePrimary(verified.id);
      // Remove the old address so it can no longer be used to sign in.
      if (previous && previous.id !== verified.id) await removeEmail(previous);
      toast.success("Email updated.");
      close();
    } catch (error) {
      showError(error, "Couldn't change your email. Please try again.");
    }
  };

  if (!user) return null;

  return (
    <Card>
      <div className="flex flex-col gap-2">
        <AccountCardHeader
          title="Email"
          onEdit={isChanging ? undefined : () => setIsChanging(true)}
        />
        {!isChanging && (
          <p className="font-medium">
            {user.primaryEmailAddress?.emailAddress ?? "No email yet"}
          </p>
        )}

        {isChanging && !pending && (
          <form
            className="flex flex-col gap-4"
            noValidate
            onSubmit={emailForm.handleSubmit(sendCode)}
          >
            <FormTextField
              control={emailForm.control}
              name="email"
              label="New email"
              type="email"
              autoComplete="email"
              className="max-w-100"
            />
            <p className="text-sm text-muted">
              We'll email a code to the new address to check it's yours.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onPress={close}>
                Cancel
              </Button>
              <Button
                type="submit"
                isDisabled={emailForm.formState.isSubmitting}
                isLoading={emailForm.formState.isSubmitting}
              >
                Send code
              </Button>
            </div>
          </form>
        )}

        {pending && (
          <form
            className="flex flex-col gap-4"
            noValidate
            onSubmit={codeForm.handleSubmit(verify)}
          >
            <FormTextField
              control={codeForm.control}
              name="code"
              label={`Code sent to ${pending.emailAddress}`}
              autoComplete="one-time-code"
              className="max-w-100"
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onPress={close}>
                Cancel
              </Button>
              <Button
                type="submit"
                isDisabled={codeForm.formState.isSubmitting}
                isLoading={codeForm.formState.isSubmitting}
              >
                Verify and update
              </Button>
            </div>
          </form>
        )}
      </div>
    </Card>
  );
}
