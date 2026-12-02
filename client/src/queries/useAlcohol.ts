import { useAuth } from "@clerk/react";
import { alcoholListSchema } from "@health-tracker/shared";
import { useQuery } from "@tanstack/react-query";
import { useApi } from "@/queries/useApi";
import { type DateRange, dateRangeQuery } from "@/utils/utils";

export const alcoholQueryKey = ["alcohol"];

/**
 * The user's alcohol entries, newest first. Pass `startDate` and/or `endDate` (`YYYY-MM-DD`, inclusive) for
 * only those in that range; leave them out for all of them.
 */
export const useAlcohol = (range: DateRange = {}) => {
  const { userId } = useAuth();
  const api = useApi();
  const query = dateRangeQuery(range);

  return useQuery({
    // Each range is cached separately; invalidating `alcoholQueryKey` still clears them all.
    queryKey: [...alcoholQueryKey, userId, query],
    enabled: !!userId,
    queryFn: () => api(`/alcohol${query}`, { schema: alcoholListSchema }),
  });
};
