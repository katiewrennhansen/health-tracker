import { z } from "zod";
import { isoDateSchema, userTodaySchema } from "./common.ts";

/** GET /api/summary query: the user's own today (see `userTodaySchema`). */
export const summaryQuerySchema = z.object({ date: userTodaySchema });

const total = z.int().min(0);

/**
 * Totals for the user's week: today and the 6 days before it. Day counts count each calendar day
 * once, however many entries cover it.
 */
export const weekSummarySchema = z.strictObject({
  workouts: total,
  /** Minutes of all the week's workouts. */
  trainingMinutes: total,
  drinks: total,
  /** Days on a trip, counting the day of travelling home. */
  travelDays: total,
  /** Days ill; an illness's end date is the first day it's over, so it doesn't count. */
  illnessDays: total,
  /** Days injured; an injury's end date is the first day it's healed, so it doesn't count. */
  injuryDays: total,
});

/**
 * Training load as a rolling 7-day total for each of the last 4 weeks, for the trend chart, with the
 * user's healthy range: 0.8–1.3× the weekly average of the 4 weeks before this one (the same band
 * the readiness rules use).
 */
export const rollingLoadSchema = z.strictObject({
  /** 28 days ending today, oldest first; each `total` is the load of the 7 days ending that day. */
  days: z.array(
    z.strictObject({ date: isoDateSchema, total: z.number().min(0) }),
  ),
  /** The healthy range, or null with no earlier load to compare. */
  range: z
    .strictObject({ low: z.number().min(0), high: z.number().min(0) })
    .nullable(),
  /** Today's 7-day total ÷ the weekly average, or null with no earlier load. */
  ratio: z.number().min(0).nullable(),
});

/**
 * GET /api/summary response: figures worked out from what the user logged, with no LLM involved
 * (today's advice is GET /api/advice).
 */
export const summarySchema = z.strictObject({
  /**
   * Average sleep per check-in in whole minutes, across all the user's check-ins: days without a
   * check-in don't count (4, 6 and 10 hours over 3 check-ins average 400 minutes). Null with none.
   */
  averageSleep: z.int().min(0).max(1440).nullable(),
  week: weekSummarySchema,
  rollingLoad: rollingLoadSchema,
});

export type WeekSummary = z.infer<typeof weekSummarySchema>;
export type RollingLoad = z.infer<typeof rollingLoadSchema>;
export type Summary = z.infer<typeof summarySchema>;
