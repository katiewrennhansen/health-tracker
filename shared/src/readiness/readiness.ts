/**
 * Today's readiness (rest, easy, moderate or go), the headline and summary explaining it, and a
 * suggested session, worked out from the factors. This is the rules-only version of the advice: it
 * always works, so the server falls back to it when the LLM can't write the wording.
 */
import { parseISO } from "date-fns";
import {
  type Advice,
  type Factor,
  type Readiness,
  readinessSchema,
} from "../advice.ts";
import { type ReadinessInputs, readinessFactors } from "./factors.ts";
import { capitalize, toIsoDay } from "./helpers.ts";
import { lastSevenDays, loadSummary } from "./trainingLoad.ts";

export const readinessLevels = readinessSchema.options;

/**
 * Readiness from the factors: any "rest" factor (the hard rule) means rest; otherwise start at
 * "go" and drop a level for each factor that limits it, never below "easy".
 */
export const readinessFromFactors = (factors: readonly Factor[]): Readiness => {
  if (factors.some((f) => f.effect === "rest")) return "rest";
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

/** Whether an illness is active today (it limits readiness or forces rest). */
export const isUnwell = (factors: readonly Factor[]) =>
  factors.some((f) => f.key === "illness" && f.effect !== "none");

/** The session for the level, except that any active illness means no exercise at all. */
const suggestedSessionFor = (
  readiness: Readiness,
  factors: readonly Factor[],
) => {
  return isUnwell(factors)
    ? "No exercise today, not even a walk. Rest until you feel better."
    : sessions[readiness];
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
export const assessReadiness = (
  inputs: ReadinessInputs,
  date: string,
): Advice => {
  const today = parseISO(date);
  const factors = readinessFactors(inputs, today);
  const readiness = readinessFromFactors(factors);

  return {
    date,
    readiness,
    levelNumber: readinessLevels.indexOf(readiness) + 1,
    headline: headlines[readiness],
    summary: summaryFor(readiness, factors),
    suggestedSession: suggestedSessionFor(readiness, factors),
    factors,
    hasCheckedInToday: inputs.checkIns.some((c) => c.date === toIsoDay(today)),
    trainingLoad: {
      days: lastSevenDays(inputs.activities, today),
      ...loadSummary(inputs.activities, today),
    },
  };
};
