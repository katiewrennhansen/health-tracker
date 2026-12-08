import { Router } from "express";
import { adviceQuerySchema } from "@health-tracker/shared";
import { signedInUserId } from "../middleware/auth.ts";
import { adviceRateLimit } from "../middleware/rate-limit.ts";
import { getAdvice } from "../services/advice.ts";

const adviceRouter = Router();

/**
 * GET /api/advice?date=YYYY-MM-DD: today's advice for the signed-in user (see `getAdvice`). `date`
 * is the user's own today (the server can't know their time zone).
 */
adviceRouter.get("/", adviceRateLimit, async (req, res) => {
  const query = adviceQuerySchema.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: "Invalid date", issues: query.error.issues });
    return;
  }
  res.json(await getAdvice(signedInUserId(req), query.data.date));
});

export default adviceRouter;
