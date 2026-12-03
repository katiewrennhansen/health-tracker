import { activityListSchema } from "@health-tracker/shared";
import { activitiesQueryKey } from "@/queries/useActivities";
import { usePaginatedList } from "@/queries/usePaginatedList";
import type { DateRange } from "@/utils/utils";

/**
 * The user's activities, a page at a time for an infinitely scrolling table (see `usePaginatedList`).
 * Optionally only those in `range`.
 */
export const usePaginatedActivities = (range: DateRange = {}) =>
  usePaginatedList({
    queryKey: activitiesQueryKey,
    path: "/activities",
    schema: activityListSchema,
    range,
  });
