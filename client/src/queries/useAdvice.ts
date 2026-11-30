import { useAuth } from "@clerk/react";
import { adviceSchema } from "@health-tracker/shared";
import { useQuery } from "@tanstack/react-query";
import { useApi } from "@/queries/useApi";
import { today } from "@/utils/utils";

/** Prefix for every advice query; invalidate this after logging or changing anything. */
export const adviceQueryKey = ["advice"] as const;

/**
 * Today's advice from the server: readiness, the factors behind it and the 7-day training load.
 * Sends the user's local date, since "today" depends on their time zone.
 */
export const useAdvice = () => {
  const { userId } = useAuth();
  const api = useApi();
  const date = today();

  return useQuery({
    // Keyed by user and date, so a new day (or a different user) never shows stale advice.
    queryKey: [...adviceQueryKey, userId, date],
    enabled: Boolean(userId),
    queryFn: () =>
      api(`/advice?date=${encodeURIComponent(date)}`, {
        schema: adviceSchema,
      }),
  });
};
