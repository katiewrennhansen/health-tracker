import {
  type IllnessInput,
  type IllnessPatch,
  illnessSchema,
} from "@health-tracker/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { illnessesQueryKey } from "@/queries/useIllnesses";
import { adviceQueryKey } from "@/queries/useAdvice";
import { summaryQueryKey } from "@/queries/useMonthSummary";
import { useApi } from "@/queries/useApi";

export const useIllnessesMutations = () => {
  const api = useApi();
  const queryClient = useQueryClient();

  // Refetch this list, today's advice and the summaries, which are worked out from everything logged.
  const refetchIllnesses = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: illnessesQueryKey }),
      queryClient.invalidateQueries({ queryKey: adviceQueryKey }),
      queryClient.invalidateQueries({ queryKey: summaryQueryKey }),
    ]);

  const createIllness = useMutation({
    mutationFn: (input: IllnessInput) =>
      api("/illnesses", {
        method: "POST",
        body: input,
        schema: illnessSchema,
      }),
    onSuccess: refetchIllnesses,
  });

  const updateIllness = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: IllnessPatch }) =>
      api(`/illnesses/${id}`, {
        method: "PATCH",
        body: patch,
        schema: illnessSchema,
      }),
    onSuccess: refetchIllnesses,
  });

  const deleteIllness = useMutation({
    mutationFn: (id: string) => api(`/illnesses/${id}`, { method: "DELETE" }),
    onSuccess: refetchIllnesses,
  });

  return { createIllness, updateIllness, deleteIllness };
};
