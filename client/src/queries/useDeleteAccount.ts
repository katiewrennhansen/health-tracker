import { useAuth, useClerk, useReverification } from "@clerk/react";
import { accountDeletedSchema } from "@health-tracker/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";

/**
 * Permanently deletes the signed-in user's account: all their data here and their Clerk account.
 * The server only does it if they verified in the last few minutes; otherwise Clerk's
 * `useReverification` shows its "confirm it's you" prompt and retries. Afterwards it clears the
 * cache and signs out.
 */
export const useDeleteAccount = () => {
  const { getToken } = useAuth();
  const { signOut } = useClerk();
  const queryClient = useQueryClient();

  // useReverification reads the Response: a 403 in Clerk's reverification format opens the prompt,
  // then this runs again with a fresh token.
  const requestDelete = useReverification(async () => {
    const token = await getToken();
    return fetch("/api/users", {
      method: "DELETE",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  });

  return useMutation({
    mutationFn: async () => {
      const result: unknown = await requestDelete();
      if (!accountDeletedSchema.safeParse(result).success) {
        throw new Error("The account wasn't deleted");
      }
    },
    onSuccess: async () => {
      queryClient.clear();
      await signOut({ redirectUrl: "/sign-up" });
    },
  });
};
