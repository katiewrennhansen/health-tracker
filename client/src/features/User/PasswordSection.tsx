import { useReverification, useUser as useClerkUser } from "@clerk/react";
import type { UpdateUserPasswordParams } from "@clerk/react/types";
import {
  type PasswordChange,
  passwordChangeSchema,
} from "@health-tracker/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button, FormCheckboxField, FormTextField, toast } from "@/ui";
import { clerkErrorMessage } from "@/utils/clerkErrors";

const emptyForm: PasswordChange = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
  signOutOfOtherSessions: true,
};

/**
 * Changes the Clerk password, or sets one for someone who signed up without (e.g. with Google).
 * Clerk checks the current password and its password rules, and may first ask the user to confirm
 * it's them, since this is a sensitive change.
 */
export function PasswordSection() {
  const { user } = useClerkUser();
  const updatePassword = useReverification((params: UpdateUserPasswordParams) =>
    user?.updatePassword(params),
  );
  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { isSubmitting },
  } = useForm<PasswordChange>({
    resolver: zodResolver(passwordChangeSchema),
    defaultValues: emptyForm,
  });

  if (!user) return null;
  const hasPassword = user.passwordEnabled;

  const onSubmit = async ({
    currentPassword,
    newPassword,
    signOutOfOtherSessions,
  }: PasswordChange) => {
    if (hasPassword && currentPassword === "") {
      setError("currentPassword", { message: "Enter your current password" });
      return;
    }
    try {
      await updatePassword({
        ...(hasPassword ? { currentPassword } : {}),
        newPassword,
        signOutOfOtherSessions,
      });
      toast.success(hasPassword ? "Password changed." : "Password set.");
      reset(emptyForm);
    } catch (error) {
      const message = clerkErrorMessage(
        error,
        "Couldn't change your password. Please try again.",
      );
      if (message) toast.danger(message);
    }
  };

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={handleSubmit(onSubmit)}
    >
      {!hasPassword && (
        <p className="text-sm text-muted">
          You sign in without a password. Set one to also sign in with your
          email and password.
        </p>
      )}
      {hasPassword && (
        <FormTextField
          control={control}
          name="currentPassword"
          label="Current password"
          type="password"
          autoComplete="current-password"
          className="max-w-100"
        />
      )}
      <div className="gap-6 sm:flex">
        <FormTextField
          control={control}
          name="newPassword"
          label="New password"
          type="password"
          autoComplete="new-password"
          className="max-w-100"
        />
        <FormTextField
          control={control}
          name="confirmPassword"
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          className="max-w-100"
        />
      </div>
      <FormCheckboxField
        control={control}
        name="signOutOfOtherSessions"
        label="Sign out of other devices"
      />
      <div className="flex justify-end">
        <Button
          type="submit"
          isDisabled={isSubmitting}
          isLoading={isSubmitting}
        >
          {hasPassword ? "Change password" : "Set password"}
        </Button>
      </div>
    </form>
  );
}
