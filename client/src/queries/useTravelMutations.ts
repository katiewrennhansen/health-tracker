import { type TravelInput, travelSchema } from "@health-tracker/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { travelQueryKey } from "@/queries/useTravel";
import { adviceQueryKey } from "@/queries/useAdvice";
import { useApi } from "@/queries/useApi";

export const useTravelMutations = () => {
  const api = useApi();
  const queryClient = useQueryClient();

  // Refetch this list and today's advice, which is worked out from everything logged.
  const refetchTravel = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: travelQueryKey }),
      queryClient.invalidateQueries({ queryKey: adviceQueryKey }),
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

  return { createTravel };
};
