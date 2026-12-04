import { useAuth } from "@clerk/react";
import { userSchema } from "@health-tracker/shared";
import { useQuery } from "@tanstack/react-query";
import { useApi } from "@/queries/useApi";

export const userQueryKey = ["user"];

/** The signed-in user's profile, or null if they haven't saved one yet. */
export const useUser = () => {
  const { userId } = useAuth();
  const api = useApi();

  return useQuery({
    queryKey: [...userQueryKey, userId],
    enabled: !!userId,
    queryFn: () =>
      api("/users/getLoggedInUser", { schema: userSchema.nullable() }),
  });
};
