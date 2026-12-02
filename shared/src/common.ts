import { z } from "zod";

/** Calendar date as `YYYY-MM-DD`, with no time or timezone. */
export const isoDateSchema = z.iso.date();

/** `YYYY-MM-DD` strings sort like dates, so a plain comparison works. A missing end date passes. */
export const endsOnOrAfterStart = (dates: {
  startDate?: string;
  endDate?: string | null;
}) => !dates.startDate || !dates.endDate || dates.endDate >= dates.startDate;

/** Refinement options for `endsOnOrAfterStart`: puts the error on the end date field. */
export const endDateMessage = {
  message: "End date can't be before the start date",
  path: ["endDate"],
};

/** Refinement for patch schemas: an empty patch is rejected. */
export const isNotEmpty = (patch: object) => Object.keys(patch).length > 0;

/**
 * Query string for filtering a list by date, e.g. `?startDate=2026-10-10&endDate=2026-12-01`.
 * Both ends are optional and inclusive; leave one out for no limit on that side. Unknown
 * parameters are rejected, so a typo like `start=` returns 400 instead of every entry.
 */
export const dateRangeQuerySchema = z
  .strictObject({
    startDate: isoDateSchema.optional(),
    endDate: isoDateSchema.optional(),
  })
  .refine(endsOnOrAfterStart, endDateMessage);

export type DateRangeQuery = z.infer<typeof dateRangeQuerySchema>;
