import {
  type ActivityInput,
  type ActivityPatch,
  activitySchema,
} from "@health-tracker/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { activitiesQueryKey } from "@/queries/useActivities";
import { adviceQueryKey } from "@/queries/useAdvice";
import { summaryQueryKey } from "@/queries/useMonthSummary";
import { useApi } from "@/queries/useApi";

export const useActivitiesMutation = () => {
  const api = useApi();
  const queryClient = useQueryClient();

  // Refetch this list, today's advice and the summaries, which are worked out from everything logged.
  const refetchActivities = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: activitiesQueryKey }),
      queryClient.invalidateQueries({ queryKey: adviceQueryKey }),
      queryClient.invalidateQueries({ queryKey: summaryQueryKey }),
    ]);

  const createActivity = useMutation({
    mutationFn: (input: ActivityInput) =>
      api("/activities", {
        method: "POST",
        body: input,
        schema: activitySchema,
      }),
    onSuccess: refetchActivities,
  });

  const updateActivity = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: ActivityPatch }) =>
      api(`/activities/${id}`, {
        method: "PATCH",
        body: patch,
        schema: activitySchema,
      }),
    onSuccess: refetchActivities,
  });

  const deleteActivity = useMutation({
    mutationFn: (id: string) => api(`/activities/${id}`, { method: "DELETE" }),
    onSuccess: refetchActivities,
  });

  return { createActivity, updateActivity, deleteActivity };
};
