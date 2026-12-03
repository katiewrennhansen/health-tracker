import { illnessListSchema } from "@health-tracker/shared";
import { illnessesQueryKey } from "@/queries/useIllnesses";
import { usePaginatedList } from "@/queries/usePaginatedList";
import type { DateRange } from "@/utils/utils";

/**
 * The user's illnesses, a page at a time for an infinitely scrolling table (see `usePaginatedList`).
 * Optionally only those in `range`.
 */
export const usePaginatedIllnesses = (range: DateRange = {}) =>
  usePaginatedList({
    queryKey: illnessesQueryKey,
    path: "/illnesses",
    schema: illnessListSchema,
    range,
  });
