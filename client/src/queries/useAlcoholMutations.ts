import { type AlcoholInput, alcoholSchema } from "@health-tracker/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { alcoholQueryKey } from "@/queries/useAlcohol";
import { adviceQueryKey } from "@/queries/useAdvice";
import { useApi } from "@/queries/useApi";

export const useAlcoholMutations = () => {
  const api = useApi();
  const queryClient = useQueryClient();

  // Refetch this list and today's advice, which is worked out from everything logged.
  const refetchAlcohol = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: alcoholQueryKey }),
      queryClient.invalidateQueries({ queryKey: adviceQueryKey }),
    ]);

  const createAlcohol = useMutation({
    mutationFn: (input: AlcoholInput) =>
      api("/alcohol", {
        method: "POST",
        body: input,
        schema: alcoholSchema,
      }),
    onSuccess: refetchAlcohol,
  });

  return { createAlcohol };
};
