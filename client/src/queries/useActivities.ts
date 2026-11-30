import { useAuth } from "@clerk/react";
import { activityListSchema } from "@health-tracker/shared";
import { useQuery } from "@tanstack/react-query";
import { useApi } from "@/queries/useApi";

export const activitiesQueryKey = ["activities"];

export const useActivities = () => {
  const { userId } = useAuth();
  const api = useApi();

  return useQuery({
    queryKey: [...activitiesQueryKey, userId],
    enabled: !!userId,
    queryFn: () => api("/activities", { schema: activityListSchema }),
  });
};
