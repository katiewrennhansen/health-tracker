import type { DateRangeQuery } from "@health-tracker/shared";
import {
  type AnyColumn,
  type SQL,
  gt,
  gte,
  isNull,
  lte,
  or,
} from "drizzle-orm";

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
 * overlap the range: they start on or before `endDate`, and are ongoing (no end) or still going on
 * `startDate`. So an illness from Feb 25 to Mar 5 matches a March range.
 *
 * `endDayCounts`: whether the end date is itself one of the entry's days. False for illnesses and
 * injuries, whose end date is the first day it's over (the same rule as the advice and the shared
 * `isOngoingOn`); true for trips, whose end date is the day you travel home.
 */
export const overlapsRange = (
  start: AnyColumn,
  end: AnyColumn,
  { startDate, endDate }: DateRangeQuery,
  { endDayCounts }: { endDayCounts: boolean },
): SQL[] => {
  const filters: SQL[] = [];
  if (endDate) filters.push(lte(start, endDate));
  if (startDate) {
    const stillGoingOnStart = or(
      isNull(end),
      endDayCounts ? gte(end, startDate) : gt(end, startDate),
    );
    if (stillGoingOnStart) filters.push(stillGoingOnStart);
  }
  return filters;
};
