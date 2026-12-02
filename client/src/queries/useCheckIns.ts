import { useAuth } from "@clerk/react";
import { checkInListSchema } from "@health-tracker/shared";
import { useQuery } from "@tanstack/react-query";
import { useApi } from "@/queries/useApi";
import { type DateRange, dateRangeQuery, today } from "@/utils/utils";

export const checkInsQueryKey = ["check-ins"];

/**
 * The user's check-ins, newest first, and today's check-in if it's among them. Pass `startDate`
 * and/or `endDate` (`YYYY-MM-DD`, inclusive) for only those in that range; leave them out for all of
 * them. For `todayCheckIn`, the range must include today.
 */
export const useCheckIns = (range: DateRange = {}) => {
  const { userId } = useAuth();
  const api = useApi();
  const query = dateRangeQuery(range);

  const checkIns = useQuery({
    queryKey: [...checkInsQueryKey, userId, query],
    enabled: !!userId,
    queryFn: () => api(`/check-ins${query}`, { schema: checkInListSchema }),
  });

  const todayCheckIn = (checkIns?.data ?? []).find(
    (checkIn) => checkIn.date === today(),
  );

  return {
    data: checkIns.data,
    isPending: checkIns.isPending,
    error: checkIns.error,
    todayCheckIn,
  };
};
