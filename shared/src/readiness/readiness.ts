/**
 * Today's readiness (rest, easy, moderate or go) and the headline and summary explaining it, worked
 * out from the factors. This is the rules-only version of the advice: it always works, so an
 * LLM-written version can be checked against it later.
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

/** "a", "a and b", "a, b and c". */
const joinReasons = (reasons: readonly string[]) => {
  if (reasons.length <= 1) return reasons.join("");
  return `${reasons.slice(0, -1).join(", ")} and ${reasons.at(-1) ?? ""}`;
};

const summaryFor = (readiness: Readiness, factors: readonly Factor[]) => {
  const reasons = factors
    .filter((f) => f.reason && f.effect !== "normal" && f.effect !== "none")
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
    factors,
    hasCheckedInToday: inputs.checkIns.some((c) => c.date === toIsoDay(today)),
    trainingLoad: {
      days: lastSevenDays(inputs.activities, today),
      ...loadSummary(inputs.activities, today),
    },
  };
};
