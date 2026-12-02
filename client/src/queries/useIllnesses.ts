import { useAuth } from "@clerk/react";
import { illnessListSchema } from "@health-tracker/shared";
import { useQuery } from "@tanstack/react-query";
import { useApi } from "@/queries/useApi";
import { type DateRange, dateRangeQuery } from "@/utils/utils";

export const illnessesQueryKey = ["illnesses"];

/**
 * The user's illnesses, newest first. Pass `startDate` and/or `endDate` (`YYYY-MM-DD`, inclusive) for
 * only those that overlap the range (including ongoing ones); leave them out for all of them.
 */
export const useIllnesses = (range: DateRange = {}) => {
  const { userId } = useAuth();
  const api = useApi();
  const query = dateRangeQuery(range);

  return useQuery({
    // Each range is cached separately; invalidating `illnessesQueryKey` still clears them all.
    queryKey: [...illnessesQueryKey, userId, query],
    enabled: !!userId,
    queryFn: () => api(`/illnesses${query}`, { schema: illnessListSchema }),
  });
};
