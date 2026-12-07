import {
  type AlcoholInput,
  type AlcoholPatch,
  alcoholSchema,
} from "@health-tracker/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { alcoholQueryKey } from "@/queries/useAlcohol";
import { adviceQueryKey } from "@/queries/useAdvice";
import { summaryQueryKey } from "@/queries/useMonthSummary";
import { useApi } from "@/queries/useApi";

export const useAlcoholMutations = () => {
  const api = useApi();
  const queryClient = useQueryClient();

  // Refetch this list, today's advice and the summaries, which are worked out from everything logged.
  const refetchAlcohol = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: alcoholQueryKey }),
      queryClient.invalidateQueries({ queryKey: adviceQueryKey }),
      queryClient.invalidateQueries({ queryKey: summaryQueryKey }),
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

  const updateAlcohol = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: AlcoholPatch }) =>
      api(`/alcohol/${id}`, {
        method: "PATCH",
        body: patch,
        schema: alcoholSchema,
      }),
    onSuccess: refetchAlcohol,
  });

  const deleteAlcohol = useMutation({
    mutationFn: (id: string) => api(`/alcohol/${id}`, { method: "DELETE" }),
    onSuccess: refetchAlcohol,
  });

  return { createAlcohol, updateAlcohol, deleteAlcohol };
};
