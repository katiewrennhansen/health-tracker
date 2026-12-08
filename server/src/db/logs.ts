import { type UserLogs, daysBefore, weekEnding } from "@health-tracker/shared";
import { and, desc, eq, gte, isNull, lte, min } from "drizzle-orm";
import { getAverageSleep } from "./check-ins.ts";
import { db } from "./client.ts";
import { onDateInRange, overlapsRange } from "./date-range.ts";
import {
  activities,
  alcohol,
  dailyCheckins,
  illnesses,
  injuries,
  travel,
} from "./schema.ts";

/*
 * The queries behind today's advice and the week summary, for one user on `date` (`YYYY-MM-DD`,
 * the user's today). Each fetches only the date range and columns its users need.
 */

/** Days of workouts the training load needs: this week plus the 4 weeks before it. */
const loadHistoryDays = 35;
/** Check-ins the soreness baseline needs: today's plus the 14 before it. */
const checkInHistory = 15;
/** Recent trips to look through for the current one and the last one the user came back from. */
const recentTrips = 10;

/** A `{ from, to }` week as the range the date-range conditions take. */
const toRange = ({ from, to }: { from: string; to: string }) => ({
  startDate: from,
  endDate: to,
});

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
    })
    .from(dailyCheckins)
    .where(and(eq(dailyCheckins.userId, userId), lte(dailyCheckins.date, date)))
    .orderBy(desc(dailyCheckins.date))
    .limit(checkInHistory);
};

/** Drinks logged this week (last night's included). */
const getWeeksDrinks = (userId: string, date: string) => {
  return db
    .select({ date: alcohol.date, drinks: alcohol.drinks })
    .from(alcohol)
    .where(
      and(
        eq(alcohol.userId, userId),
        isNull(alcohol.deletedAt),
        ...onDateInRange(alcohol.date, toRange(weekEnding(date))),
      ),
    );
};

/** Illnesses going on at some point this week (the rules pick out today's). */
const getWeeksIllnesses = (userId: string, date: string) => {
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
        ...overlapsRange(
          illnesses.startDate,
          illnesses.endDate,
          toRange(weekEnding(date)),
          { endDayCounts: false },
        ),
      ),
    );
};

/** Injuries healing at some point this week (the rules pick out today's). */
const getWeeksInjuries = (userId: string, date: string) => {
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
        ...overlapsRange(
          injuries.startDate,
          injuries.endDate,
          toRange(weekEnding(date)),
          { endDayCounts: false },
        ),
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

/**
 * The date of the user's first workout up to `date` (all time, not deleted), or null with none.
 * Training load only averages over weeks since then.
 */
const getFirstActivityDate = async (userId: string, date: string) => {
  const [row] = await db
    .select({ firstDate: min(activities.date) })
    .from(activities)
    .where(
      and(
        eq(activities.userId, userId),
        isNull(activities.deletedAt),
        lte(activities.date, date),
      ),
    );
  return row?.firstDate ?? null;
};

/**
 * Everything the user logged that today's advice and their week summary are worked out from,
 * fetched once, in parallel (see `UserLogs` for what each list covers). `date` is the user's today.
 */
export const getLogs = async (
  userId: string,
  date: string,
): Promise<UserLogs> => {
  const [
    workouts,
    checkIns,
    drinks,
    weeksIllnesses,
    weeksInjuries,
    trips,
    averageSleepMinutes,
    firstActivityDate,
  ] = await Promise.all([
    getRecentWorkouts(userId, date),
    getRecentCheckIns(userId, date),
    getWeeksDrinks(userId, date),
    getWeeksIllnesses(userId, date),
    getWeeksInjuries(userId, date),
    getRecentTrips(userId, date),
    getAverageSleep(userId, date),
    getFirstActivityDate(userId, date),
  ]);

  return {
    activities: workouts,
    checkIns,
    alcohol: drinks,
    illnesses: weeksIllnesses,
    injuries: weeksInjuries,
    travel: trips,
    averageSleepMinutes,
    firstActivityDate,
  };
};
