import { Input, Label, TextField } from "@heroui/react";
import { useState } from "react";
import { useDeleteAccount } from "@/queries/useDeleteAccount";
import { Button, Modal, toast } from "@/ui";
import { clerkErrorMessage } from "@/utils/clerkErrors";

/** What the user types to confirm, so the account can't be deleted with one stray click. */
const confirmWord = "DELETE";

/**
 * Deletes the account for good: everything logged here and the Clerk sign-in. Opens a dialog that
 * explains what's lost and asks the user to type DELETE; Clerk may also ask them to confirm it's
 * them. Afterwards they're signed out.
 */
export function DeleteAccountSection() {
  const deleteAccount = useDeleteAccount();
  const [isConfirming, setIsConfirming] = useState(false);
  const [typed, setTyped] = useState("");

  const close = () => {
    setIsConfirming(false);
    setTyped("");
  };

  const handleDelete = async () => {
    try {
      await deleteAccount.mutateAsync();
    } catch (error) {
      const message = clerkErrorMessage(
        error,
        "Couldn't delete your account. Please try again.",
      );
      if (message) toast.danger(message);
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="max-w-prose text-sm text-muted">
        Permanently deletes your account and everything you've logged. This
        can't be undone.
      </p>
      <Button variant="danger" onPress={() => setIsConfirming(true)}>
        Delete account
      </Button>

      {isConfirming && (
        <Modal title="Delete your account?" onClose={close} size="sm">
          <div className="flex flex-col gap-4">
            <p className="text-sm">
              Your workouts, check-ins and every other entry will be deleted,
              along with your sign-in. This can't be undone.
            </p>
            <TextField value={typed} onChange={setTyped} autoComplete="off">
              <Label>Type {confirmWord} to confirm</Label>
              <Input />
            </TextField>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onPress={close}>
                Cancel
              </Button>
              <Button
                variant="danger"
                isDisabled={typed !== confirmWord || deleteAccount.isPending}
                isLoading={deleteAccount.isPending}
                onPress={() => void handleDelete()}
              >
                Delete account
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
