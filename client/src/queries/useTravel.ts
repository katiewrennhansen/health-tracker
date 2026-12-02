import { useAuth } from "@clerk/react";
import { travelListSchema } from "@health-tracker/shared";
import { useQuery } from "@tanstack/react-query";
import { useApi } from "@/queries/useApi";
import { type DateRange, dateRangeQuery } from "@/utils/utils";

export const travelQueryKey = ["travel"];

/**
 * The user's trips, newest first. Pass `startDate` and/or `endDate` (`YYYY-MM-DD`, inclusive) for
 * only those that overlap the range (including ongoing ones); leave them out for all of them.
 */
export const useTravel = (range: DateRange = {}) => {
  const { userId } = useAuth();
  const api = useApi();
  const query = dateRangeQuery(range);

  return useQuery({
    // Each range is cached separately; invalidating `travelQueryKey` still clears them all.
    queryKey: [...travelQueryKey, userId, query],
    enabled: !!userId,
    queryFn: () => api(`/travel${query}`, { schema: travelListSchema }),
  });
};
