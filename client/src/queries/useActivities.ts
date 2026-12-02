import { useAuth } from "@clerk/react";
import { activityListSchema } from "@health-tracker/shared";
import { useQuery } from "@tanstack/react-query";
import { useApi } from "@/queries/useApi";
import { type DateRange, dateRangeQuery } from "@/utils/utils";

export const activitiesQueryKey = ["activities"];

/**
 * The user's activities, newest first. Pass `startDate` and/or `endDate` (`YYYY-MM-DD`, inclusive) for
 * only those in that range; leave them out for all of them.
 */
export const useActivities = (range: DateRange = {}) => {
  const { userId } = useAuth();
  const api = useApi();
  const query = dateRangeQuery(range);

  return useQuery({
    // Each range is cached separately; invalidating `activitiesQueryKey` still clears them all.
    queryKey: [...activitiesQueryKey, userId, query],
    enabled: !!userId,
    queryFn: () => api(`/activities${query}`, { schema: activityListSchema }),
  });
};
