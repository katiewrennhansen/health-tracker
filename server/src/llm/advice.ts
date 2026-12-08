import {
  type Advice,
  type AdviceText,
  adviceTextSchema,
  isUnwell,
} from "@health-tracker/shared";
import { createHash } from "node:crypto";
import { zodTextFormat } from "openai/helpers/zod";
import { config } from "../config.ts";
import type { adviceSource } from "../db/schema.ts";
import { openai } from "./client.ts";

/** Who wrote the advice wording: the LLM, or the rules. */
export type AdviceSource = (typeof adviceSource.enumValues)[number];

/** Calls to make before giving up on invalid output: the first try plus one retry. */
const maxAttempts = 2;

/** What the model is told every time. The signals arrive separately as JSON. */
const instructions = `You write the daily training advice in a workout tracking app.

You receive JSON with today's readiness level, already decided by fixed rules, and the factors that limit it or force rest (an empty list means nothing does).
Write the advice for that readiness level:
- "headline": at most 6 words, sentence case, no full stop.
- "summary": 1 to 3 short sentences explaining today's level from the factors that limit it or force rest. Don't name the level itself. If nothing limits it, say so in one sentence.
- "suggestedSession": one concrete session that fits the level, with a duration and an effort out of 10 (e.g. "30–40 min easy run or ride, effort 3–4 out of 10"). When illness is one of the factors, suggest a light walk at most, with no heavy exercise.

Rules:
- Never change, question or argue against the readiness level. Your words must match it.
- Use only the facts in the JSON. Don't invent numbers, symptoms or history.
- Be conservative. This is training guidance, not medical advice: don't diagnose or suggest treatment. When illness is a factor, you may suggest seeing a doctor if symptoms get worse.
- Write to the user as "you", in plain, friendly English.

Readiness levels, lowest to highest: rest, easy, moderate, go.
Training load is duration × effort per session; "ratio" is this week's total over the usual weekly average (null when there's no earlier load).`;

/**
 * The facts the model writes from: the rules' result, without the chart data. Only factors that
 * limit readiness or force rest are sent, so the model doesn't pad the summary with the rest.
 */
const adviceSignals = (advice: Advice) => ({
  readiness: advice.readiness,
  factors: advice.factors
    .filter((factor) => factor.effect !== "none")
    .map(({ label, detail, effect, reason }) => ({
      label,
      detail,
      effect,
      reason,
    })),
  trainingLoad: {
    sevenDayTotal: advice.trainingLoad.sevenDayTotal,
    weeklyAverage: advice.trainingLoad.weeklyAverage,
    ratio: advice.trainingLoad.ratio,
  },
  hasCheckedInToday: advice.hasCheckedInToday,
});

/**
 * A fingerprint of the facts the wording is written from. Saved wording is reused while it matches,
 * and written again once anything logged changes it.
 */
export const signalsHash = (advice: Advice) =>
  createHash("sha256")
    .update(JSON.stringify(adviceSignals(advice)))
    .digest("hex");

/** The model's reply as AdviceText, or null if it was cut off, refused or doesn't fit the schema. */
const requestAdviceText = async (signals: string) => {
  const response = await openai.responses.create({
    model: config.OPENAI_MODEL,
    instructions,
    input: signals,
    reasoning: { effort: "low" },
    text: { format: zodTextFormat(adviceTextSchema, "advice_text") },
  });
  if (response.status !== "completed") return null;

  try {
    const parsed = adviceTextSchema.safeParse(JSON.parse(response.output_text));
    return parsed.success ? parsed.data : null;
  } catch {
    // Not JSON at all (e.g. a refusal).
    return null;
  }
};

/**
 * The LLM-written headline, summary and suggested session for advice the rules have already worked
 * out. Retries once when the reply is invalid; throws if it's still invalid, or if the API call
 * fails (the SDK already retries network and server errors), so the caller can fall back to the
 * rules-only wording.
 */
export const generateAdviceText = async (
  advice: Advice,
): Promise<AdviceText> => {
  const signals = JSON.stringify(adviceSignals(advice));
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const text = await requestAdviceText(signals);
    if (text) return text;
  }
  throw new Error(`LLM advice was invalid after ${maxAttempts} attempts`);
};

/**
 * Today's advice with LLM-written wording on top of the rules-only advice. The hard rules always
 * win:
 * - Readiness, the factors and the training load always come from the rules; the model only writes
 *   the headline, summary and suggested session.
 * - On a rest day (fever, chest symptoms or a severe illness) the model isn't asked at all, so
 *   nothing it writes can argue against resting.
 * - While an illness is active, the suggested session stays the rules' "light walk at most".
 * If the LLM call fails or its reply is still invalid after the retry, the rules-only advice is
 * returned as it is, so advice is always available. `source` says which one it is.
 */
export const writeAdvice = async (
  advice: Advice,
): Promise<{ advice: Advice; source: AdviceSource }> => {
  if (advice.readiness === "rest") return { advice, source: "rules" };

  try {
    const text = await generateAdviceText(advice);
    return {
      advice: {
        ...advice,
        headline: text.headline,
        summary: text.summary,
        suggestedSession: isUnwell(advice.factors)
          ? advice.suggestedSession
          : text.suggestedSession,
      },
      source: "llm",
    };
  } catch (err) {
    console.error("LLM advice failed; using the rules-only advice", err);
    return { advice, source: "rules" };
  }
};
