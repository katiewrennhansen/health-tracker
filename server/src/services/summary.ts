import {
  type Summary,
  type UserLogs,
  type WeekSummary,
  daysCovered,
  rollingLoad,
  weekEnding,
} from "@health-tracker/shared";
import { getLogs } from "../db/logs.ts";

/** Whether `date` falls from `from` to `to`, both included (`YYYY-MM-DD` strings sort like dates). */
const isBetween = (date: string, from: string, to: string) =>
  date >= from && date <= to;

/**
 * Totals for the week ending on `date` (the user's today): `date` and the 6 days before it. Days
 * travelling, injured and ill count each day once, however many entries cover it; a trip's day
 * home counts, an illness's or injury's end date doesn't.
 */
export const weekSummary = (logs: UserLogs, date: string): WeekSummary => {
  const { from, to } = weekEnding(date);
  const workouts = logs.activities.filter((activity) =>
    isBetween(activity.date, from, to),
  );

  return {
    workouts: workouts.length,
    trainingMinutes: workouts.reduce(
      (sum, activity) => sum + activity.durationMinutes,
      0,
    ),
    drinks: logs.alcohol
      .filter((entry) => isBetween(entry.date, from, to))
      .reduce((sum, entry) => sum + entry.drinks, 0),
    travelDays: daysCovered(logs.travel, from, to, { endDayCounts: true }),
    illnessDays: daysCovered(logs.illnesses, from, to, { endDayCounts: false }),
    injuryDays: daysCovered(logs.injuries, from, to, { endDayCounts: false }),
  };
};

/**
 * The user's summary for `date` (their today), worked out from their logs with no LLM involved:
 * their average sleep across all check-ins, their week's totals (today and the 6 days before), and
 * their rolling 7-day training load over the last 4 weeks.
 */
export const getSummary = async (
  userId: string,
  date: string,
): Promise<Summary> => {
  const logs = await getLogs(userId, date);
  return {
    averageSleep: logs.averageSleepMinutes,
    week: weekSummary(logs, date),
    rollingLoad: rollingLoad(logs.activities, date, logs.firstActivityDate),
  };
};
