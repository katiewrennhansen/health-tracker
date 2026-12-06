import { differenceInCalendarDays, parseISO } from "date-fns";
import { z } from "zod";
import { isoDateSchema } from "./common.ts";

/** Readiness levels, lowest to highest. */
export const readinessSchema = z.enum(["rest", "easy", "moderate", "go"]);

export const factorKeySchema = z.enum([
  "trainingLoad",
  "sleep",
  "alcohol",
  "illness",
  "injury",
  "soreness",
  "travel",
]);

/**
 * How a factor affects today: forces a rest day, limits (lowers) readiness, is within the usual
 * range, or doesn't apply (nothing logged).
 */
export const factorEffectSchema = z.enum(["rest", "limits", "none"]);

/** One thing behind today's readiness, compared with the user's usual. */
export const factorSchema = z.strictObject({
  key: factorKeySchema,
  label: z.string(),
  /** Short comparison with the usual, e.g. "6.1 h · usual 7.2 h". */
  detail: z.string(),
  effect: factorEffectSchema,
  /** Phrase for the summary when the factor matters, e.g. "you had 3 drinks last night". */
  reason: z.string().optional(),
});

/** One day's training load, for the 7-day chart. */
export const dayLoadSchema = z.strictObject({
  date: isoDateSchema,
  load: z.number().min(0),
  /** False when nothing was logged that day (shown differently from a logged load of 0). */
  hasSessions: z.boolean(),
});

/** GET /api/advice response: today's readiness, the reasons for it, and the load chart data. */
export const adviceSchema = z.strictObject({
  /** The day this advice is for, in the user's time zone. */
  date: isoDateSchema,
  readiness: readinessSchema,
  /** 1 (rest) to 4 (go), for "2 of 4". */
  levelNumber: z.int().min(1).max(4),
  headline: z.string(),
  summary: z.string(),
  /** A concrete session for today that fits the readiness level. */
  suggestedSession: z.string(),
  factors: z.array(factorSchema),
  /** Whether today's check-in has been done (the advice is less complete without it). */
  hasCheckedInToday: z.boolean(),
  trainingLoad: z.strictObject({
    /** The 7 days ending today, oldest first. */
    days: z.array(dayLoadSchema).length(7),
    sevenDayTotal: z.number().min(0),
    /** Weekly average over the 4 weeks before this one. */
    weeklyAverage: z.number().min(0),
    /** `sevenDayTotal / weeklyAverage`, or null with no earlier load to compare. */
    ratio: z.number().min(0).nullable(),
  }),
});

/**
 * The wording the LLM writes for advice whose readiness the rules have already decided. The model
 * never picks the readiness level; it only explains it and suggests a session to match.
 */
export const adviceTextSchema = z.strictObject({
  /** A few words, e.g. "Keep it light today". */
  headline: z.string().trim().min(1).max(60),
  /** One to three sentences on why, from the factors. */
  summary: z.string().trim().min(1).max(400),
  /** A concrete session for today, e.g. "30–40 min easy run or ride, effort 3–4 out of 10". */
  suggestedSession: z.string().trim().min(1).max(200),
});

/**
 * GET /api/advice query. The client sends its own local date, since "today" depends on the user's
 * time zone. Only dates within a day of the server's date are accepted (time zones span about
 * ±14 hours), so advice can't be requested for arbitrary days.
 */
export const adviceQuerySchema = z.object({
  date: isoDateSchema.refine(
    (date) =>
      Math.abs(differenceInCalendarDays(parseISO(date), new Date())) <= 1,
    { message: "Date must be today in your time zone" },
  ),
});

export type Readiness = z.infer<typeof readinessSchema>;
export type FactorKey = z.infer<typeof factorKeySchema>;
export type FactorEffect = z.infer<typeof factorEffectSchema>;
export type Factor = z.infer<typeof factorSchema>;
export type DayLoad = z.infer<typeof dayLoadSchema>;
export type Advice = z.infer<typeof adviceSchema>;
export type AdviceText = z.infer<typeof adviceTextSchema>;
