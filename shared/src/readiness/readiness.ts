/**
 * Today's readiness (rest, easy, moderate or go), the headline and summary explaining it, and a
 * suggested session, worked out from the factors. This is the rules-only version of the advice: it
 * always works, so the server falls back to it when the LLM can't write the wording.
 */
import {
  type Advice,
  type Factor,
  type Readiness,
  readinessSchema,
} from "../advice.ts";
import type { UserLogs } from "../logs.ts";
import { readinessFactors } from "./factors.ts";
import { capitalize } from "./helpers.ts";
import { lastSevenDays, loadSummary } from "./trainingLoad.ts";

export const readinessLevels = readinessSchema.options;

/** Whether an illness is active today (it limits readiness or forces rest). */
export const isUnwell = (factors: readonly Factor[]) =>
  factors.some((f) => f.key === "illness" && f.effect !== "none");

/**
 * Readiness from the factors: any "rest" factor (the hard rule: fever, chest symptoms or a severe
 * illness) means rest. Any other active illness means "easy" (a light walk at most). Otherwise
 * start at "go" and drop a level for each factor that limits it, never below "easy".
 */
export const readinessFromFactors = (factors: readonly Factor[]): Readiness => {
  if (factors.some((f) => f.effect === "rest")) return "rest";
  if (isUnwell(factors)) return "easy";
  const limiting = factors.filter((f) => f.effect === "limits").length;
  const index = Math.max(1, readinessLevels.length - 1 - limiting);
  return readinessLevels[index] ?? "easy";
};

const headlines: Record<Readiness, string> = {
  rest: "Rest today",
  easy: "Keep it light today",
  moderate: "A steady day",
  go: "Good to go",
};

const closingLines: Record<Readiness, string> = {
  rest: "Recovering now gets you back sooner.",
  easy: "An easy day now sets up a better week.",
  moderate: "Train, but keep something in reserve.",
  go: "A good day for a quality session.",
};

const sessions: Record<Readiness, string> = {
  rest: "No training today. Rest and recover.",
  easy: "20–30 min easy walk, ride or swim, effort 2–3 out of 10",
  moderate: "40–60 min steady session, effort 5–6 out of 10",
  go: "Your planned session; hard efforts are fine, effort 7–8 out of 10",
};

/** The session while unwell without fever or chest symptoms: no heavy exercise, a walk at most. */
const unwellSession =
  "Light walk at most: 20–30 min, effort 1–2 out of 10. No heavy exercise.";

/**
 * The session for the level. On a rest day (fever, chest symptoms or a severe illness) that's no
 * training; with any other active illness, a light walk at most.
 */
const suggestedSessionFor = (
  readiness: Readiness,
  factors: readonly Factor[],
) => {
  if (readiness !== "rest" && isUnwell(factors)) return unwellSession;
  return sessions[readiness];
};

/** "a", "a and b", "a, b and c". */
const joinReasons = (reasons: readonly string[]) => {
  if (reasons.length <= 1) return reasons.join("");
  return `${reasons.slice(0, -1).join(", ")} and ${reasons.at(-1) ?? ""}`;
};

const summaryFor = (readiness: Readiness, factors: readonly Factor[]) => {
  const reasons = factors
    .filter((f) => f.reason && f.effect !== "none")
    .map((f) => f.reason ?? "");
  if (reasons.length === 0) {
    return `Nothing you've logged is holding you back. ${closingLines[readiness]}`;
  }
  return `${capitalize(joinReasons(reasons))}. ${closingLines[readiness]}`;
};

/**
 * Today's advice from everything logged: readiness, the headline and summary explaining it, each
 * factor, and the 7-day training load for the chart. `date` is "today" in the user's time zone.
 */
export const assessReadiness = (logs: UserLogs, date: string): Advice => {
  const factors = readinessFactors(logs, date);
  const readiness = readinessFromFactors(factors);

  return {
    date,
    readiness,
    levelNumber: readinessLevels.indexOf(readiness) + 1,
    headline: headlines[readiness],
    summary: summaryFor(readiness, factors),
    suggestedSession: suggestedSessionFor(readiness, factors),
    factors,
    hasCheckedInToday: logs.checkIns.some((c) => c.date === date),
    trainingLoad: {
      days: lastSevenDays(logs.activities, date),
      ...loadSummary(logs.activities, date, logs.firstActivityDate),
    },
  };
};
