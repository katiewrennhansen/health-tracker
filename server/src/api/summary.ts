import { Router } from "express";
import { monthSummaryQuerySchema } from "@health-tracker/shared";
import { getMonthSummary } from "../db/summary.ts";
import { signedInUserId } from "../middleware/auth.ts";

const summaryRouter = Router();

/**
 * GET /api/summary/month?date=YYYY-MM-DD: the signed-in user's totals for the month so far (the
 * 1st up to `date`). `date` is the user's own today (the server can't know their time zone).
 */
summaryRouter.get("/month", async (req, res) => {
  const userId = signedInUserId(req);
  const query = monthSummaryQuerySchema.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: "Invalid date", issues: query.error.issues });
    return;
  }
  res.json(await getMonthSummary(userId, query.data.date));
});

export default summaryRouter;
