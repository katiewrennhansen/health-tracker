import { type Advice, assessReadiness } from "@health-tracker/shared";
import { type SavedAdvice, getSavedAdvice, saveAdvice } from "../db/advice.ts";
import { getLogs } from "../db/logs.ts";
import { signalsHash, writeAdvice } from "../llm/advice.ts";

/**
 * How long rules-only wording saved after an LLM failure is reused before the LLM is tried again.
 * Long enough that an outage doesn't make every request wait for the LLM to fail, short enough that
 * the LLM wording comes back soon after.
 */
const fallbackReuseMs = 15 * 60 * 1000;

/** Whether saved wording still fits today's signals (and, if it's a fallback, isn't too old). */
const canReuse = (
  saved: SavedAdvice & { updatedAt: Date },
  hash: string,
  now: number,
) =>
  saved.signalsHash === hash &&
  (saved.source === "llm" || now - saved.updatedAt.getTime() < fallbackReuseMs);

/**
 * Today's advice for the user on `date` (their today). The rules work out readiness, the factors
 * and the training load from their logs every time (cheap and always current). The LLM wording is
 * saved per user per day and reused while the signals it was written from are unchanged, so a
 * second request the same day makes no LLM call; logging, editing or deleting something that
 * changes the signals gets new wording. If the LLM fails, the rules' own wording is used.
 */
export const getAdvice = async (
  userId: string,
  date: string,
): Promise<Advice> => {
  const rulesAdvice = assessReadiness(await getLogs(userId, date), date);
  const hash = signalsHash(rulesAdvice);

  const saved = await getSavedAdvice(userId, date);
  if (saved && canReuse(saved, hash, Date.now())) {
    const { headline, summary, suggestedSession } = saved;
    return { ...rulesAdvice, headline, summary, suggestedSession };
  }

  const { advice, source } = await writeAdvice(rulesAdvice);
  const { headline, summary, suggestedSession } = advice;
  await saveAdvice(userId, date, {
    signalsHash: hash,
    source,
    headline,
    summary,
    suggestedSession,
  });
  return advice;
};
