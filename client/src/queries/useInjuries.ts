import { useAuth } from "@clerk/react";
import { injuryListSchema } from "@health-tracker/shared";
import { useQuery } from "@tanstack/react-query";
import { useApi } from "@/queries/useApi";
import { type DateRange, dateRangeQuery } from "@/utils/utils";

export const injuriesQueryKey = ["injuries"];

/**
 * The user's injuries, newest first. Pass `startDate` and/or `endDate` (`YYYY-MM-DD`, inclusive) for
 * only those that overlap the range (including ongoing ones); leave them out for all of them.
 */
export const useInjuries = (range: DateRange = {}) => {
  const { userId } = useAuth();
  const api = useApi();
  const query = dateRangeQuery(range);

  return useQuery({
    // Each range is cached separately; invalidating `injuriesQueryKey` still clears them all.
    queryKey: [...injuriesQueryKey, userId, query],
    enabled: !!userId,
    queryFn: () => api(`/injuries${query}`, { schema: injuryListSchema }),
  });
};
