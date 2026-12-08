import { useAuth } from "@clerk/react";
import { summarySchema } from "@health-tracker/shared";
import { useQuery } from "@tanstack/react-query";
import { useApi } from "@/queries/useApi";
import { today } from "@/utils/utils";

/** Prefix for every summary query; invalidate this after logging or changing anything. */
export const summaryQueryKey = ["summary"] as const;

/**
 * Figures worked out on the server from what the user logged, with no LLM involved: their average
 * sleep across all check-ins, and their last 7 days' totals. Sends the user's local date, since
 * "today" depends on their time zone. (Today's advice is `useAdvice`.)
 */
export const useSummary = () => {
  const { userId } = useAuth();
  const api = useApi();
  const date = today();

  return useQuery({
    // Keyed by user and date, so a new day (or a different user) never shows stale figures.
    queryKey: [...summaryQueryKey, userId, date],
    enabled: Boolean(userId),
    queryFn: () =>
      api(`/summary?date=${encodeURIComponent(date)}`, {
        schema: summarySchema,
      }),
  });
};
