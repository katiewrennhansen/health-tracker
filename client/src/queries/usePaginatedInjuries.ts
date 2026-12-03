import { injuryListSchema } from "@health-tracker/shared";
import { injuriesQueryKey } from "@/queries/useInjuries";
import { usePaginatedList } from "@/queries/usePaginatedList";
import type { DateRange } from "@/utils/utils";

/**
 * The user's injuries, a page at a time for an infinitely scrolling table (see `usePaginatedList`).
 * Optionally only those in `range`.
 */
export const usePaginatedInjuries = (range: DateRange = {}) =>
  usePaginatedList({
    queryKey: injuriesQueryKey,
    path: "/injuries",
    schema: injuryListSchema,
    range,
  });
