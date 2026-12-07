import { z } from "zod";
import { userTodaySchema } from "./common.ts";

/** GET /api/summary/month query: the user's own today; the summary covers its month up to it. */
export const monthSummaryQuerySchema = z.object({ date: userTodaySchema });

const total = z.int().min(0);

/**
 * GET /api/summary/month response: totals for the month so far (the 1st up to and including the
 * user's today). Day counts count each calendar day once, however many entries cover it.
 */
export const monthSummarySchema = z.strictObject({
  workouts: total,
  /** Minutes of all the month's workouts. */
  trainingMinutes: total,
  drinks: total,
  /** Days on a trip, counting the day of travelling home. */
  travelDays: total,
  /** Days injured; an injury's end date is the first day it's healed, so it doesn't count. */
  injuryDays: total,
  /** Days ill; an illness's end date is the first day it's over, so it doesn't count. */
  illnessDays: total,
});

export type MonthSummary = z.infer<typeof monthSummarySchema>;
