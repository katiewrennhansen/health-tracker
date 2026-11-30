import {
  type CheckInInput,
  type CheckInPatch,
  checkInSchema,
} from "@health-tracker/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { checkInsQueryKey } from "@/queries/useCheckIns";
import { adviceQueryKey } from "@/queries/useAdvice";
import { useApi } from "@/queries/useApi";

export const useCheckInsMutation = () => {
  const api = useApi();
  const queryClient = useQueryClient();

  // Refetch this list and today's advice, which is worked out from everything logged.
  const refetchCheckIns = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: checkInsQueryKey }),
      queryClient.invalidateQueries({ queryKey: adviceQueryKey }),
    ]);

  const createCheckin = useMutation({
    mutationFn: (input: CheckInInput) =>
      api("/check-ins", {
        method: "POST",
        body: input,
        schema: checkInSchema,
      }),
    onSuccess: refetchCheckIns,
  });

  const updateCheckIn = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: CheckInPatch }) =>
      api(`/check-ins/${id}`, {
        method: "PATCH",
        body: patch,
        schema: checkInSchema,
      }),
    onSuccess: refetchCheckIns,
  });

  return { createCheckin, updateCheckIn };
};
