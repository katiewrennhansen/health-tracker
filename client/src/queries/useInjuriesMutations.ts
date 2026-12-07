import {
  type InjuryInput,
  type InjuryPatch,
  injurySchema,
} from "@health-tracker/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { injuriesQueryKey } from "@/queries/useInjuries";
import { adviceQueryKey } from "@/queries/useAdvice";
import { summaryQueryKey } from "@/queries/useMonthSummary";
import { useApi } from "@/queries/useApi";

export const useInjuriesMutations = () => {
  const api = useApi();
  const queryClient = useQueryClient();

  // Refetch this list, today's advice and the summaries, which are worked out from everything logged.
  const refetchInjuries = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: injuriesQueryKey }),
      queryClient.invalidateQueries({ queryKey: adviceQueryKey }),
      queryClient.invalidateQueries({ queryKey: summaryQueryKey }),
    ]);

  const createInjury = useMutation({
    mutationFn: (input: InjuryInput) =>
      api("/injuries", {
        method: "POST",
        body: input,
        schema: injurySchema,
      }),
    onSuccess: refetchInjuries,
  });

  const updateInjury = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: InjuryPatch }) =>
      api(`/injuries/${id}`, {
        method: "PATCH",
        body: patch,
        schema: injurySchema,
      }),
    onSuccess: refetchInjuries,
  });

  const deleteInjury = useMutation({
    mutationFn: (id: string) => api(`/injuries/${id}`, { method: "DELETE" }),
    onSuccess: refetchInjuries,
  });

  return { createInjury, updateInjury, deleteInjury };
};
