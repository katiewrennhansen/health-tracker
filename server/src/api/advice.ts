import { Router } from "express";
import { adviceQuerySchema, assessReadiness } from "@health-tracker/shared";
import {
  type SavedAdvice,
  getReadinessInputs,
  getSavedAdvice,
  saveAdvice,
} from "../db/advice.ts";
import { signalsHash, writeAdvice } from "../llm/advice.ts";
import { signedInUserId } from "../middleware/auth.ts";
import { adviceRateLimit } from "../middleware/rate-limit.ts";

const adviceRouter = Router();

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
 * GET /api/advice?date=YYYY-MM-DD: today's advice for the signed-in user. `date` is the user's own
 * today (the server can't know their time zone).
 *
 * The rules work out readiness, the factors and the training load on every request (cheap and
 * always current). The LLM wording is saved per user per day and reused while the signals it was
 * written from are unchanged, so a second request the same day makes no LLM call; logging,
 * editing or deleting something that changes the signals gets new wording.
 */
adviceRouter.get("/", adviceRateLimit, async (req, res) => {
  const userId = signedInUserId(req);
  const query = adviceQuerySchema.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: "Invalid date", issues: query.error.issues });
    return;
  }
  const { date } = query.data;

  const rulesAdvice = assessReadiness(
    await getReadinessInputs(userId, date),
    date,
  );
  const hash = signalsHash(rulesAdvice);

  const saved = await getSavedAdvice(userId, date);
  if (saved && canReuse(saved, hash, Date.now())) {
    const { headline, summary, suggestedSession } = saved;
    res.json({ ...rulesAdvice, headline, summary, suggestedSession });
    return;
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
  res.json(advice);
});

export default adviceRouter;
