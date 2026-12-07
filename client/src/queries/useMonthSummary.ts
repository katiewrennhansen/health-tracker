import { useAuth } from "@clerk/react";
import { monthSummarySchema } from "@health-tracker/shared";
import { useQuery } from "@tanstack/react-query";
import { useApi } from "@/queries/useApi";
import { today } from "@/utils/utils";

/** Prefix for every summary query; invalidate this after logging or changing anything. */
export const summaryQueryKey = ["summary"] as const;

/**
 * The month so far, worked out on the server: workouts, training time, drinks, and days travelling,
 * injured and ill. Sends the user's local date, since "this month" depends on their time zone.
 */
export const useMonthSummary = () => {
  const { userId } = useAuth();
  const api = useApi();
  const date = today();

  return useQuery({
    // Keyed by user and date, so a new day (or a different user) never shows stale totals.
    queryKey: [...summaryQueryKey, "month", userId, date],
    enabled: Boolean(userId),
    queryFn: () =>
      api(`/summary/month?date=${encodeURIComponent(date)}`, {
        schema: monthSummarySchema,
      }),
  });
};
