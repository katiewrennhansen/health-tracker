import { useAuth } from "@clerk/react";
import { activityListSchema } from "@health-tracker/shared";
import { useQuery } from "@tanstack/react-query";
import { useApi } from "@/queries/useApi";

export const activitiesQueryKey = ["activities"];

type ActivityDates = { startDate?: string | null; endDate?: string | null };

/**
 * The user's activities, newest first. Pass `startDate` and/or `endDate` (`YYYY-MM-DD`, inclusive)
 * to get only that range; leave them out for every activity.
 */
export const useActivities = ({ startDate, endDate }: ActivityDates = {}) => {
  const { userId } = useAuth();
  const api = useApi();

  const params = new URLSearchParams();
  if (startDate) params.set("startDate", startDate);
  if (endDate) params.set("endDate", endDate);

  return useQuery({
    queryKey: [...activitiesQueryKey, userId, params.toString()],
    enabled: !!userId,
    queryFn: () =>
      api(`/activities?${params.toString()}`, { schema: activityListSchema }),
  });
};
