import type { DateRangeQuery } from "@health-tracker/shared";
import { type AnyColumn, type SQL, gte, isNull, lte, or } from "drizzle-orm";

/**
 * Conditions for entries with one date (activities, alcohol, check-ins) that falls in the range.
 * Returns no conditions for a missing end, so spread the result into `and(...)`.
 */
export const onDateInRange = (
  date: AnyColumn,
  { startDate, endDate }: DateRangeQuery,
): SQL[] => {
  const filters: SQL[] = [];
  if (startDate) filters.push(gte(date, startDate));
  if (endDate) filters.push(lte(date, endDate));
  return filters;
};

/**
 * Conditions for entries with a start and an optional end (illnesses, injuries, travel) that
 * overlap the range: they start on or before `endDate`, and are ongoing (no end) or end on or
 * after `startDate`. So an illness from Feb 25 to Mar 3 matches a March range.
 */
export const overlapsRange = (
  start: AnyColumn,
  end: AnyColumn,
  { startDate, endDate }: DateRangeQuery,
): SQL[] => {
  const filters: SQL[] = [];
  if (endDate) filters.push(lte(start, endDate));
  if (startDate) {
    const stillGoingOnStart = or(isNull(end), gte(end, startDate));
    if (stillGoingOnStart) filters.push(stillGoingOnStart);
  }
  return filters;
};
