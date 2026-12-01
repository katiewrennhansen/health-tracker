import { type UserInput, userSchema } from "@health-tracker/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useApi } from "@/queries/useApi";
import { userQueryKey } from "@/queries/useUser";

export const useUserMutations = () => {
  const api = useApi();
  const queryClient = useQueryClient();

  /** Saves the whole profile; the server creates the user's row the first time. */
  const saveUser = useMutation({
    mutationFn: (profile: UserInput) =>
      api("/users", { method: "PUT", body: profile, schema: userSchema }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: userQueryKey }),
  });

  return { saveUser };
};
