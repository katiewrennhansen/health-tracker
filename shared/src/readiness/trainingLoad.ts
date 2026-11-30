/**
 * Training load: how much training the user has done, as duration × effort per session, and this
 * week compared with the usual. Pure functions, so they can be unit tested without React or the API.
 */
import { subDays } from "date-fns";
import type { Activity } from "../activity.ts";
import type { Advice, DayLoad } from "../advice.ts";
import { toIsoDay } from "./helpers.ts";

/** The parts of an activity that training load uses. */
export type ActivityLoadInput = Pick<
  Activity,
  "date" | "durationMinutes" | "effort"
>;

/** This week's load compared with the usual (the chart's days aside). */
export type LoadSummary = Omit<Advice["trainingLoad"], "days">;

/**
 * This week's load above this multiple of the previous 4 weeks' weekly average counts as a sharp
 * increase (the acute:chronic workload ratio, ACWR).
 *
 * Research: reviews find a small-to-moderate, inconsistent link between load spikes and injury, and
 * no validated cut-off; ACWR is best used to spot abrupt changes, not to predict injury. 1.3 is the
 * top of the commonly quoted 0.8–1.3 range, so it errs on the cautious side (1.5 would flag only
 * large jumps).
 */
export const highLoadRatio = 1.3;

/** Weeks of history the current week is compared with. */
const chronicWeeks = 4;

/** Training load for one session: minutes × effort (1–10). */
export const sessionLoad = (
  activity: Pick<ActivityLoadInput, "durationMinutes" | "effort">,
) => activity.durationMinutes * activity.effort;

/** Total load per day, keyed by `YYYY-MM-DD`. Days with no sessions are missing. */
const loadByDay = (activities: readonly ActivityLoadInput[]) => {
  const totals = new Map<string, number>();
  for (const activity of activities) {
    totals.set(
      activity.date,
      (totals.get(activity.date) ?? 0) + sessionLoad(activity),
    );
  }
  return totals;
};

/**
 * `count` consecutive days as `YYYY-MM-DD`, newest first, starting `skip` days before `today`.
 * `daysBefore(today, 7)` is this week (today and the 6 days before it); `daysBefore(today, 28, 7)`
 * is the 4 weeks before that.
 */
const daysBefore = (today: Date, count: number, skip = 0) =>
  Array.from({ length: count }, (_, index) =>
    toIsoDay(subDays(today, skip + index)),
  );

/** Total load across the given days. */
const totalLoadOn = (
  totals: ReadonlyMap<string, number>,
  days: readonly string[],
) => days.reduce((sum, day) => sum + (totals.get(day) ?? 0), 0);

/** Load for each of the 7 days ending on `today`, oldest first. */
export const lastSevenDays = (
  activities: readonly ActivityLoadInput[],
  today: Date,
): DayLoad[] => {
  const totals = loadByDay(activities);
  return daysBefore(today, 7)
    .reverse()
    .map((date) => {
      const load = totals.get(date);
      return { date, load: load ?? 0, hasSessions: load !== undefined };
    });
};

/**
 * This week's load compared with the weekly average of the 4 weeks before it. The previous weeks
 * don't include this week ("uncoupled"), which avoids the ratio partly comparing a week with
 * itself, a known flaw of the original ACWR calculation.
 */
export const loadSummary = (
  activities: readonly ActivityLoadInput[],
  today: Date,
): LoadSummary => {
  const totals = loadByDay(activities);
  const thisWeek = daysBefore(today, 7);
  const previousWeeks = daysBefore(today, 7 * chronicWeeks, 7);

  const sevenDayTotal = totalLoadOn(totals, thisWeek);
  const weeklyAverage = totalLoadOn(totals, previousWeeks) / chronicWeeks;
  const ratio = weeklyAverage > 0 ? sevenDayTotal / weeklyAverage : null;

  return { sevenDayTotal, weeklyAverage, ratio };
};
