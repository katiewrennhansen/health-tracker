import { z } from "zod";
import { userTodaySchema } from "./common.ts";

/** GET /api/summary query: the user's own today (see `userTodaySchema`). */
export const summaryQuerySchema = z.object({ date: userTodaySchema });

const total = z.int().min(0);

/**
 * Totals for the user's last 7 days: ending today once today's check-in is done, otherwise ending
 * yesterday. Day counts count each calendar day once, however many entries cover it.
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
});

export type WeekSummary = z.infer<typeof weekSummarySchema>;
export type Summary = z.infer<typeof summarySchema>;
