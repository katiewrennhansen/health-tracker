import { travelListSchema } from "@health-tracker/shared";
import { travelQueryKey } from "@/queries/useTravel";
import { usePaginatedList } from "@/queries/usePaginatedList";
import type { DateRange } from "@/utils/utils";

/**
 * The user's trips, a page at a time for an infinitely scrolling table (see `usePaginatedList`).
 * Optionally only those in `range`.
 */
export const usePaginatedTravel = (range: DateRange = {}) =>
  usePaginatedList({
    queryKey: travelQueryKey,
    path: "/travel",
    schema: travelListSchema,
    range,
  });
