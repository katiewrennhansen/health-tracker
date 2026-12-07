import { isoDateSchema } from "@health-tracker/shared";
import { differenceInCalendarDays, format, parseISO, subDays } from "date-fns";
import { createParser } from "nuqs";

/** Today in the user's time zone, as YYYY-MM-DD (the "en-CA" locale formats dates that way). */
export const today = (): string => {
  return new Date().toLocaleDateString("en-CA");
};

/** The local calendar day `days` days before today, as YYYY-MM-DD (0 is today). */
export const daysAgo = (days: number): string =>
  format(subDays(new Date(), days), "yyyy-MM-dd");

export const hours = (minutes: number) => `${(minutes / 60).toFixed(1)} h`;

/** A stored `YYYY-MM-DD` date as shown in tables, e.g. "Nov 18 2026". */
export const formatDate = (isoDate: string) =>
  format(parseISO(isoDate), "MMM dd yyyy");

/** A whole number with thousands separators, e.g. 1484.6 → "1,485". */
export const formatNumber = (value: number) =>
  Math.round(value).toLocaleString();

/** "knee" → "Knee". */
export const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

/** Day number of something that started on `startDate`: 1 on the day it started. */
export const dayNumber = (startDate: string) =>
  differenceInCalendarDays(new Date(), parseISO(startDate)) + 1;

/**
 * nuqs parser for a `YYYY-MM-DD` URL param, kept as a string. Anything else (e.g. a hand-edited
 * `10/10/26`) reads as no date, so it can't crash a date picker or be sent to the API.
 */
export const parseAsIsoDate = createParser({
  parse: (value) => (isoDateSchema.safeParse(value).success ? value : null),
  serialize: (value: string) => value,
});

/** A date range for the list endpoints; each end is `YYYY-MM-DD`, or empty/`null` for no limit. */
export type DateRange = { startDate?: string | null; endDate?: string | null };

/**
 * The range as a query string for a list endpoint, leaving out empty ends:
 * `{ startDate: "2026-03-01" }` → `"?startDate=2026-03-01"`, `{}` → `""`.
 */
export const dateRangeQuery = ({ startDate, endDate }: DateRange = {}) => {
  const params = new URLSearchParams();
  if (startDate) params.set("startDate", startDate);
  if (endDate) params.set("endDate", endDate);
  return params.size > 0 ? `?${params.toString()}` : "";
};
