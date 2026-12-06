import { useReverification, useUser as useClerkUser } from "@clerk/react";
import type { UpdateUserPasswordParams } from "@clerk/react/types";
import {
  type PasswordChange,
  passwordChangeSchema,
} from "@health-tracker/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { AccountCardHeader } from "@/features/User/AccountCardHeader";
import { Button, Card, FormCheckboxField, FormTextField, toast } from "@/ui";
import { clerkErrorMessage } from "@/utils/clerkErrors";

const emptyForm: PasswordChange = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
  signOutOfOtherSessions: true,
};

/**
 * The "Password" card: a masked password (never the real one, which only Clerk knows), with Edit
 * opening the form to change it, or to set one for someone who signed up without (e.g. with
 * Google). Clerk checks the current password and its password rules, and may first ask the user to
 * confirm it's them, since this is a sensitive change. Cancel clears what was typed and closes it.
 */
export function PasswordSection() {
  const { user } = useClerkUser();
  const [isEditing, setIsEditing] = useState(false);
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

  const close = () => {
    reset(emptyForm);
    setIsEditing(false);
  };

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
      close();
    } catch (error) {
      const message = clerkErrorMessage(
        error,
        "Couldn't change your password. Please try again.",
      );
      if (message) toast.danger(message);
    }
  };

  return (
    <Card>
      <div className="flex flex-col gap-2">
        <AccountCardHeader
          title="Password"
          onEdit={isEditing ? undefined : () => setIsEditing(true)}
        />
        {!isEditing &&
          (hasPassword ? (
            <p className="font-medium tracking-widest">********</p>
          ) : (
            <p className="text-muted">No password set</p>
          ))}
        {isEditing && (
          <form
            className="flex flex-col gap-4"
            noValidate
            onSubmit={handleSubmit(onSubmit)}
          >
            {!hasPassword && (
              <p className="text-sm text-muted">
                You sign in without a password. Set one to also sign in with
                your email and password.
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
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onPress={close}
                isDisabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                isDisabled={isSubmitting}
                isLoading={isSubmitting}
              >
                {hasPassword ? "Change password" : "Set password"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </Card>
  );
}
