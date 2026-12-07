import type { MonthSummary } from "@health-tracker/shared";
import {
  type Column,
  and,
  count,
  eq,
  gte,
  isNull,
  lte,
  or,
  sql,
} from "drizzle-orm";
import { db } from "./client.ts";
import { activities, alcohol, illnesses, injuries, travel } from "./schema.ts";

/*
 * The month summary for one user: the month of `date` (`YYYY-MM-DD`, the user's today), from the
 * 1st up to and including `date`. Deleted entries don't count.
 */

/** A trip, illness or injury's dates. */
type Span = { startDate: string; endDate: string | null };

/** The 1st of the month `date` is in. */
const firstOfMonth = (date: string) => `${date.slice(0, 7)}-01`;

/** Condition for a span that's going on at some point from `from` to `to` (inclusive). */
const overlaps = (
  startDate: Column,
  endDate: Column,
  from: string,
  to: string,
) => and(lte(startDate, to), or(isNull(endDate), gte(endDate, from)));

/**
 * How many calendar days from `from` to `to` (inclusive) have at least one span going on. Each day
 * counts once, however many spans cover it. `endDayCounts`: whether a span's end date is one of its
 * days (yes for a trip's day home; no for an illness or injury, whose end date is the first day
 * it's over). Date-only strings, so UTC arithmetic is exact.
 */
const daysCovered = (
  spans: readonly Span[],
  from: string,
  to: string,
  endDayCounts: boolean,
) => {
  let days = 0;
  for (
    const day = new Date(`${from}T00:00:00Z`);
    day.toISOString().slice(0, 10) <= to;
    day.setUTCDate(day.getUTCDate() + 1)
  ) {
    const iso = day.toISOString().slice(0, 10);
    const goingOn = spans.some(
      ({ startDate, endDate }) =>
        startDate <= iso &&
        (endDate === null || (endDayCounts ? endDate >= iso : endDate > iso)),
    );
    if (goingOn) days++;
  }
  return days;
};

/** The user's totals for the month so far, worked out in parallel queries. */
export const getMonthSummary = async (
  userId: string,
  date: string,
): Promise<MonthSummary> => {
  const from = firstOfMonth(date);

  const [[workouts], [drinks], trips, illnessSpans, injurySpans] =
    await Promise.all([
      db
        .select({
          workouts: count(),
          trainingMinutes: sql<number>`coalesce(sum(${activities.durationMinutes}), 0)::int`,
        })
        .from(activities)
        .where(
          and(
            eq(activities.userId, userId),
            isNull(activities.deletedAt),
            gte(activities.date, from),
            lte(activities.date, date),
          ),
        ),
      db
        .select({
          drinks: sql<number>`coalesce(sum(${alcohol.drinks}), 0)::int`,
        })
        .from(alcohol)
        .where(
          and(
            eq(alcohol.userId, userId),
            isNull(alcohol.deletedAt),
            gte(alcohol.date, from),
            lte(alcohol.date, date),
          ),
        ),
      db
        .select({ startDate: travel.startDate, endDate: travel.endDate })
        .from(travel)
        .where(
          and(
            eq(travel.userId, userId),
            isNull(travel.deletedAt),
            overlaps(travel.startDate, travel.endDate, from, date),
          ),
        ),
      db
        .select({ startDate: illnesses.startDate, endDate: illnesses.endDate })
        .from(illnesses)
        .where(
          and(
            eq(illnesses.userId, userId),
            isNull(illnesses.deletedAt),
            overlaps(illnesses.startDate, illnesses.endDate, from, date),
          ),
        ),
      db
        .select({ startDate: injuries.startDate, endDate: injuries.endDate })
        .from(injuries)
        .where(
          and(
            eq(injuries.userId, userId),
            isNull(injuries.deletedAt),
            overlaps(injuries.startDate, injuries.endDate, from, date),
          ),
        ),
    ]);

  return {
    workouts: workouts?.workouts ?? 0,
    trainingMinutes: workouts?.trainingMinutes ?? 0,
    drinks: drinks?.drinks ?? 0,
    travelDays: daysCovered(trips, from, date, true),
    illnessDays: daysCovered(illnessSpans, from, date, false),
    injuryDays: daysCovered(injurySpans, from, date, false),
  };
};
