import { Router } from "express";
import { summaryQuerySchema } from "@health-tracker/shared";
import { getSummary } from "../db/summary.ts";
import { signedInUserId } from "../middleware/auth.ts";

const summaryRouter = Router();

/**
 * GET /api/summary?date=YYYY-MM-DD: the signed-in user's figures worked out from what they logged:
 * their average sleep across all check-ins, and their last 7 days' totals (ending today once
 * today's check-in is done, otherwise yesterday). `date` is the user's own today (the server can't
 * know their time zone). No LLM call: today's advice is GET /api/advice.
 */
summaryRouter.get("/", async (req, res) => {
  const userId = signedInUserId(req);
  const query = summaryQuerySchema.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: "Invalid date", issues: query.error.issues });
    return;
  }
  res.json(await getSummary(userId, query.data.date));
});

export default summaryRouter;
