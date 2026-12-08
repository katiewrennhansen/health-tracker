import { Router } from "express";
import { summaryQuerySchema } from "@health-tracker/shared";
import { signedInUserId } from "../middleware/auth.ts";
import { getSummary } from "../services/summary.ts";

const summaryRouter = Router();

/**
 * GET /api/summary?date=YYYY-MM-DD: the signed-in user's average sleep and week totals (see
 * `getSummary`). `date` is the user's own today (the server can't know their time zone). No LLM
 * call: today's advice is GET /api/advice.
 */
summaryRouter.get("/", async (req, res) => {
  const query = summaryQuerySchema.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: "Invalid date", issues: query.error.issues });
    return;
  }
  res.json(await getSummary(signedInUserId(req), query.data.date));
});

export default summaryRouter;
