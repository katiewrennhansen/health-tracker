import type { ReadinessInputs } from "@health-tracker/shared";
import {
  type Column,
  and,
  desc,
  eq,
  gt,
  gte,
  isNull,
  lte,
  or,
} from "drizzle-orm";
import { db } from "./client.ts";
import {
  activities,
  alcohol,
  dailyCheckins,
  illnesses,
  injuries,
  travel,
} from "./schema.ts";

/*
 * The queries behind today's advice. Each fetches only the date range and columns its factor uses,
 * for one user on `date` (`YYYY-MM-DD`, the user's today).
 */

/** Days of workouts the training load needs: this week plus the 4 weeks before it. */
const loadHistoryDays = 35;
/** Check-ins the factors need: today's plus enough earlier ones for the 14-day baseline. */
const checkInHistory = 15;
/** Recent trips to look through for the current one and the last one the user came back from. */
const recentTrips = 10;

/** The calendar date `days` days before a `YYYY-MM-DD` date (date-only, so UTC arithmetic is exact). */
const daysBefore = (date: string, days: number) => {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() - days);
  return day.toISOString().slice(0, 10);
};

/**
 * Condition for an illness or injury still going on `date`: its end date is the day it was over,
 * so it must be after `date` (matches `isOngoingOn` in shared).
 */
const isOngoingOn = (startDate: Column, endDate: Column, date: string) =>
  and(lte(startDate, date), or(isNull(endDate), gt(endDate, date)));

/** Workouts (not deleted) from the last 5 weeks, for this week's load and the 4 weeks before it. */
const getRecentWorkouts = (userId: string, date: string) => {
  return db
    .select({
      date: activities.date,
      durationMinutes: activities.durationMinutes,
      effort: activities.effort,
    })
    .from(activities)
    .where(
      and(
        eq(activities.userId, userId),
        isNull(activities.deletedAt),
        gte(activities.date, daysBefore(date, loadHistoryDays - 1)),
        lte(activities.date, date),
      ),
    )
    .orderBy(desc(activities.date));
};

/** The latest check-ins up to `date`: today's, plus earlier ones for the user's usual. */
const getRecentCheckIns = (userId: string, date: string) => {
  return db
    .select({
      date: dailyCheckins.date,
      sleepMinutes: dailyCheckins.sleepMinutes,
      soreness: dailyCheckins.soreness,
      stress: dailyCheckins.stress,
    })
    .from(dailyCheckins)
    .where(and(eq(dailyCheckins.userId, userId), lte(dailyCheckins.date, date)))
    .orderBy(desc(dailyCheckins.date))
    .limit(checkInHistory);
};

/** Drinks logged for last night or today. */
const getRecentDrinks = (userId: string, date: string) => {
  return db
    .select({ date: alcohol.date, drinks: alcohol.drinks })
    .from(alcohol)
    .where(
      and(
        eq(alcohol.userId, userId),
        isNull(alcohol.deletedAt),
        gte(alcohol.date, daysBefore(date, 1)),
        lte(alcohol.date, date),
      ),
    );
};

/** Illnesses still going on `date`. */
const getActiveIllnesses = (userId: string, date: string) => {
  return db
    .select({
      startDate: illnesses.startDate,
      endDate: illnesses.endDate,
      severity: illnesses.severity,
      symptoms: illnesses.symptoms,
    })
    .from(illnesses)
    .where(
      and(
        eq(illnesses.userId, userId),
        isNull(illnesses.deletedAt),
        isOngoingOn(illnesses.startDate, illnesses.endDate, date),
      ),
    );
};

/** Injuries still healing on `date`. */
const getActiveInjuries = (userId: string, date: string) => {
  return db
    .select({
      startDate: injuries.startDate,
      endDate: injuries.endDate,
      bodyArea: injuries.bodyArea,
      severity: injuries.severity,
    })
    .from(injuries)
    .where(
      and(
        eq(injuries.userId, userId),
        isNull(injuries.deletedAt),
        isOngoingOn(injuries.startDate, injuries.endDate, date),
      ),
    );
};

/** Trips that have started, newest first: the current one and the last one the user came back from. */
const getRecentTrips = (userId: string, date: string) => {
  return db
    .select({
      startDate: travel.startDate,
      endDate: travel.endDate,
      destination: travel.destination,
      altitudeM: travel.altitudeM,
      timeZoneShift: travel.timeZoneShift,
    })
    .from(travel)
    .where(
      and(
        eq(travel.userId, userId),
        isNull(travel.deletedAt),
        lte(travel.startDate, date),
      ),
    )
    .orderBy(desc(travel.startDate), desc(travel.createdAt))
    .limit(recentTrips);
};

/** Everything today's advice is worked out from, fetched in parallel. */
export const getReadinessInputs = async (
  userId: string,
  date: string,
): Promise<ReadinessInputs> => {
  const [workouts, checkIns, drinks, activeIllnesses, activeInjuries, trips] =
    await Promise.all([
      getRecentWorkouts(userId, date),
      getRecentCheckIns(userId, date),
      getRecentDrinks(userId, date),
      getActiveIllnesses(userId, date),
      getActiveInjuries(userId, date),
      getRecentTrips(userId, date),
    ]);

  return {
    activities: workouts,
    checkIns,
    alcohol: drinks,
    illnesses: activeIllnesses,
    injuries: activeInjuries,
    travel: trips,
  };
};
