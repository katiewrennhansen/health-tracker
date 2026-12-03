import { alcoholListSchema } from "@health-tracker/shared";
import { alcoholQueryKey } from "@/queries/useAlcohol";
import { usePaginatedList } from "@/queries/usePaginatedList";
import type { DateRange } from "@/utils/utils";

/**
 * The user's alcohol entries, a page at a time for an infinitely scrolling table (see `usePaginatedList`).
 * Optionally only those in `range`.
 */
export const usePaginatedAlcohol = (range: DateRange = {}) =>
  usePaginatedList({
    queryKey: alcoholQueryKey,
    path: "/alcohol",
    schema: alcoholListSchema,
    range,
  });
