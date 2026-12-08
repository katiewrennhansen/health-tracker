import type { Activity } from "./activity.ts";
import type { Alcohol } from "./alcohol.ts";
import type { CheckIn } from "./check-ins.ts";
import type { Illness } from "./illnesses.ts";
import type { Injury } from "./injuries.ts";
import type { Travel } from "./travel.ts";

/**
 * What the user logged around `date` (their today), loaded once (the server's `getLogs`) and used
 * by both the readiness rules and the week summary. Lists are newest first. Each list covers what
 * its users need:
 * - `activities`: the last 5 weeks, for this week's training load and the 4 weeks before it.
 * - `checkIns`: today's and the 14 before it, for the soreness baseline.
 * - `alcohol`: the week (last night included).
 * - `illnesses`, `injuries`: those going on at some point in the week.
 * - `travel`: the most recent trips started by today (the current one, and the last one finished).
 */
export type UserLogs = {
  activities: readonly Pick<Activity, "date" | "durationMinutes" | "effort">[];
  checkIns: readonly Pick<CheckIn, "date" | "sleepMinutes" | "soreness">[];
  alcohol: readonly Pick<Alcohol, "date" | "drinks">[];
  illnesses: readonly Pick<
    Illness,
    "startDate" | "endDate" | "severity" | "symptoms"
  >[];
  injuries: readonly Pick<
    Injury,
    "startDate" | "endDate" | "bodyArea" | "severity"
  >[];
  travel: readonly Pick<
    Travel,
    "startDate" | "endDate" | "destination" | "altitudeM" | "timeZoneShift"
  >[];
  /**
   * The user's average sleep per check-in in minutes, across all their check-ins up to today (days
   * without one don't count), or null with none. The sleep factor's "usual", and the summary's
   * `averageSleep`.
   */
  averageSleepMinutes: number | null;
  /**
   * The date of the user's first logged workout (all time), or null with none. Training load only
   * compares with weeks since then, so a new user isn't measured against weeks before they joined.
   */
  firstActivityDate: string | null;
};
