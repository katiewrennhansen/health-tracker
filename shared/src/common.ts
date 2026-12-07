import { differenceInCalendarDays, parseISO } from "date-fns";
import { z } from "zod";

/** Calendar date as `YYYY-MM-DD`, with no time or timezone. */
export const isoDateSchema = z.iso.date();

/**
 * The user's own "today", sent by the client for endpoints that depend on it (advice, the month
 * summary), since only the browser knows the user's time zone. Only dates within a day of the
 * server's date are accepted (time zones span about ±14 hours), so arbitrary days can't be asked for.
 */
export const userTodaySchema = isoDateSchema.refine(
  (date) => Math.abs(differenceInCalendarDays(parseISO(date), new Date())) <= 1,
  { message: "Date must be today in your time zone" },
);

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

/** The date range query fields, for building a list's query schema (see `dateRangeQuerySchema`). */
export const dateRangeFields = {
  startDate: isoDateSchema.optional(),
  endDate: isoDateSchema.optional(),
};

/**
 * Query string for filtering a list by date, e.g. `?startDate=2026-10-10&endDate=2026-12-01`.
 * Both ends are optional and inclusive; leave one out for no limit on that side. Unknown
 * parameters are rejected, so a typo like `start=` returns 400 instead of every entry.
 */
export const dateRangeQuerySchema = z
  .strictObject(dateRangeFields)
  .refine(endsOnOrAfterStart, endDateMessage);

export type DateRangeQuery = z.infer<typeof dateRangeQuerySchema>;

/** The most entries one page of a list returns, and the page size when `limit` isn't sent. */
export const maxPageSize = 200;

/**
 * The page query fields for a list, e.g. `?limit=20&offset=40` for the third page of 20. Query
 * strings are text, so both are converted to numbers. `limit` is 1–200 (default 200) and `offset`
 * is how many entries to skip (default 0).
 */
export const pageFields = {
  limit: z.coerce.number().int().min(1).max(maxPageSize).default(maxPageSize),
  offset: z.coerce.number().int().min(0).default(0),
};

/**
 * Query string for a list endpoint (activities, alcohol, check-ins, illnesses, injuries, travel):
 * an optional date range and a page, e.g. `?startDate=2026-03-01&limit=20&offset=20`. Without
 * `limit` and `offset` it's the first 200.
 */
export const listQuerySchema = z
  .strictObject({ ...dateRangeFields, ...pageFields })
  .refine(endsOnOrAfterStart, endDateMessage);

export type ListQuery = z.infer<typeof listQuerySchema>;
