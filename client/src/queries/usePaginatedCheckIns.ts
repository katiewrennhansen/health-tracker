import { checkInListSchema } from "@health-tracker/shared";
import { checkInsQueryKey } from "@/queries/useCheckIns";
import { usePaginatedList } from "@/queries/usePaginatedList";
import type { DateRange } from "@/utils/utils";

/**
 * The user's check-ins, a page at a time for an infinitely scrolling table (see `usePaginatedList`).
 * Optionally only those in `range`.
 */
export const usePaginatedCheckIns = (range: DateRange = {}) =>
  usePaginatedList({
    queryKey: checkInsQueryKey,
    path: "/check-ins",
    schema: checkInListSchema,
    range,
  });
