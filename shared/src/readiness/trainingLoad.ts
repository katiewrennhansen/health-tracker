/**
 * Training load: how much training the user has done, as duration × effort per session, and this
 * week compared with the usual. Pure functions, so they can be unit tested without React or the API.
 */
import type { Advice, DayLoad } from "../advice.ts";
import {
  datesFrom,
  dayOf,
  daysBefore,
  daysInWeek,
  weekEnding,
} from "../dates.ts";
import type { UserLogs } from "../logs.ts";
import type { RollingLoad } from "../summary.ts";

/** The parts of an activity that training load uses. */
export type ActivityLoadInput = UserLogs["activities"][number];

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

/** The bottom of the healthy range, as a multiple of the weekly average (the 0.8 of 0.8–1.3). */
export const lowLoadRatio = 0.8;

/** Days the rolling load chart covers: the last 4 weeks. */
const rollingDays = 28;

/** Most weeks of history the current week is compared with. */
const chronicWeeks = 4;

/**
 * Full weeks of history needed before there's a usual week to compare with. Until then training
 * load is neutral: one unusual first week (a holiday, say) shouldn't become the baseline.
 */
export const minBaselineWeeks = 2;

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

/** Total load across the given days. */
const totalLoadOn = (
  totals: ReadonlyMap<string, number>,
  days: readonly string[],
) => days.reduce((sum, day) => sum + (totals.get(day) ?? 0), 0);

/** This week's days: `today` and the 6 days before it, oldest first. */
const thisWeek = (today: string) => {
  const { from, to } = weekEnding(today);
  return datesFrom(from, to);
};

/** Load for each of the 7 days ending on `today` (`YYYY-MM-DD`), oldest first. */
export const lastSevenDays = (
  activities: readonly ActivityLoadInput[],
  today: string,
): DayLoad[] => {
  const totals = loadByDay(activities);
  return thisWeek(today).map((date) => {
    const load = totals.get(date);
    return { date, load: load ?? 0, hasSessions: load !== undefined };
  });
};

/**
 * Full weeks before this week since the user's first logged workout, up to 4. A part week doesn't
 * count, so someone who started logging 10 days before this week has 1.
 */
const baselineWeeksFor = (today: string, firstActivityDate: string | null) => {
  const thisWeekStart = weekEnding(today).from;
  if (firstActivityDate === null || firstActivityDate >= thisWeekStart) {
    return 0;
  }
  const daysOfHistory = dayOf(firstActivityDate, thisWeekStart) - 1;
  return Math.min(chronicWeeks, Math.floor(daysOfHistory / daysInWeek));
};

/**
 * This week's load compared with the user's usual week: the weekly average of the full weeks
 * before this one since their first logged workout, up to 4. Averaging only over weeks they've been
 * logging means someone who has trained hard for years isn't told to back off for their first
 * month because the weeks before they joined count as zero. With fewer than 2 such weeks there's no
 * usual week yet, and no ratio. The previous weeks don't include this week ("uncoupled"), which
 * avoids the ratio partly comparing a week with itself, a known flaw of the original ACWR.
 */
export const loadSummary = (
  activities: readonly ActivityLoadInput[],
  today: string,
  firstActivityDate: string | null,
): LoadSummary => {
  const totals = loadByDay(activities);
  const sevenDayTotal = totalLoadOn(totals, thisWeek(today));
  const baselineWeeks = baselineWeeksFor(today, firstActivityDate);
  if (baselineWeeks < minBaselineWeeks) {
    return { sevenDayTotal, baselineWeeks, weeklyAverage: null, ratio: null };
  }

  // The baseline weeks: the ones just before this week.
  const previousWeeks = datesFrom(
    daysBefore(today, daysInWeek * (baselineWeeks + 1) - 1),
    daysBefore(today, daysInWeek),
  );
  const weeklyAverage = totalLoadOn(totals, previousWeeks) / baselineWeeks;
  const ratio = weeklyAverage > 0 ? sevenDayTotal / weeklyAverage : null;

  return { sevenDayTotal, baselineWeeks, weeklyAverage, ratio };
};

/**
 * The rolling 7-day load for each of the last 28 days ending on `today`, oldest first, with the
 * healthy range (0.8–1.3× the usual week, see `loadSummary`; null until there is one) and today's
 * ratio to it. The range is fixed at today's, so the chart shows where each day sits against what's
 * usual now. Needs the last 34 days of activities (the logs cover 35).
 */
export const rollingLoad = (
  activities: readonly ActivityLoadInput[],
  today: string,
  firstActivityDate: string | null,
): RollingLoad => {
  const totals = loadByDay(activities);
  const days = datesFrom(daysBefore(today, rollingDays - 1), today).map(
    (date) => {
      const { from, to } = weekEnding(date);
      return { date, total: totalLoadOn(totals, datesFrom(from, to)) };
    },
  );
  const { weeklyAverage, ratio } = loadSummary(
    activities,
    today,
    firstActivityDate,
  );

  return {
    days,
    range:
      weeklyAverage !== null && weeklyAverage > 0
        ? {
            low: weeklyAverage * lowLoadRatio,
            high: weeklyAverage * highLoadRatio,
          }
        : null,
    ratio,
  };
};
