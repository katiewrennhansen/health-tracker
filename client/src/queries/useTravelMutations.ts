import {
  type TravelInput,
  type TravelPatch,
  travelSchema,
} from "@health-tracker/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { travelQueryKey } from "@/queries/useTravel";
import { adviceQueryKey } from "@/queries/useAdvice";
import { summaryQueryKey } from "@/queries/useMonthSummary";
import { useApi } from "@/queries/useApi";

export const useTravelMutations = () => {
  const api = useApi();
  const queryClient = useQueryClient();

  // Refetch this list, today's advice and the summaries, which are worked out from everything logged.
  const refetchTravel = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: travelQueryKey }),
      queryClient.invalidateQueries({ queryKey: adviceQueryKey }),
      queryClient.invalidateQueries({ queryKey: summaryQueryKey }),
    ]);

  const createTravel = useMutation({
    mutationFn: (input: TravelInput) =>
      api("/travel", {
        method: "POST",
        body: input,
        schema: travelSchema,
      }),
    onSuccess: refetchTravel,
  });

  const updateTravel = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: TravelPatch }) =>
      api(`/travel/${id}`, {
        method: "PATCH",
        body: patch,
        schema: travelSchema,
      }),
    onSuccess: refetchTravel,
  });

  const deleteTravel = useMutation({
    mutationFn: (id: string) => api(`/travel/${id}`, { method: "DELETE" }),
    onSuccess: refetchTravel,
  });

  return { createTravel, updateTravel, deleteTravel };
};
