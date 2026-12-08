import type { Summary, WeekSummary } from "@health-tracker/shared";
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
import { getAverageSleep } from "./check-ins.ts";
import {
  activities,
  alcohol,
  dailyCheckins,
  illnesses,
  injuries,
  travel,
} from "./schema.ts";

/*
 * The summary for one user: their average sleep, and totals over their last 7 days (`YYYY-MM-DD`
 * dates, both ends included) worked out from what they logged. Deleted entries don't count.
 */

/** A trip, illness or injury's dates. */
type Span = { startDate: string; endDate: string | null };

/** The calendar date `days` days before a `YYYY-MM-DD` date (date-only, so UTC arithmetic is exact). */
const daysBefore = (date: string, days: number) => {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() - days);
  return day.toISOString().slice(0, 10);
};

/**
 * The last day of the user's week: `date` (their today) once today's check-in is done, otherwise
 * the day before, so an unfinished today isn't part of the week yet.
 */
const weekEnd = async (userId: string, date: string) => {
  const [todayCheckIn] = await db
    .select({ id: dailyCheckins.id })
    .from(dailyCheckins)
    .where(
      and(
        eq(dailyCheckins.userId, userId),
        isNull(dailyCheckins.deletedAt),
        eq(dailyCheckins.date, date),
      ),
    );
  return todayCheckIn ? date : daysBefore(date, 1);
};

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

/**
 * The user's totals for their last 7 days, worked out in parallel queries: ending on `date` (their
 * today) once today's check-in is done, otherwise ending the day before.
 */
export const getWeekSummary = async (
  userId: string,
  date: string,
): Promise<WeekSummary> => {
  const to = await weekEnd(userId, date);
  const from = daysBefore(to, 6);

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
            lte(activities.date, to),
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
            lte(alcohol.date, to),
          ),
        ),
      db
        .select({ startDate: travel.startDate, endDate: travel.endDate })
        .from(travel)
        .where(
          and(
            eq(travel.userId, userId),
            isNull(travel.deletedAt),
            overlaps(travel.startDate, travel.endDate, from, to),
          ),
        ),
      db
        .select({ startDate: illnesses.startDate, endDate: illnesses.endDate })
        .from(illnesses)
        .where(
          and(
            eq(illnesses.userId, userId),
            isNull(illnesses.deletedAt),
            overlaps(illnesses.startDate, illnesses.endDate, from, to),
          ),
        ),
      db
        .select({ startDate: injuries.startDate, endDate: injuries.endDate })
        .from(injuries)
        .where(
          and(
            eq(injuries.userId, userId),
            isNull(injuries.deletedAt),
            overlaps(injuries.startDate, injuries.endDate, from, to),
          ),
        ),
    ]);

  return {
    workouts: workouts?.workouts ?? 0,
    trainingMinutes: workouts?.trainingMinutes ?? 0,
    drinks: drinks?.drinks ?? 0,
    travelDays: daysCovered(trips, from, to, true),
    illnessDays: daysCovered(illnessSpans, from, to, false),
    injuryDays: daysCovered(injurySpans, from, to, false),
  };
};

/** The user's summary for `date` (their today): their average sleep and their week's totals. */
export const getSummary = async (
  userId: string,
  date: string,
): Promise<Summary> => {
  const [averageSleep, week] = await Promise.all([
    getAverageSleep(userId, date),
    getWeekSummary(userId, date),
  ]);
  return { averageSleep, week };
};
