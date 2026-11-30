import { Router } from "express";
import { adviceQuerySchema, assessReadiness } from "@health-tracker/shared";
import { getReadinessInputs } from "../db/advice.ts";
import { signedInUserId } from "../middleware/auth.ts";

const adviceRouter = Router();

/**
 * GET /api/advice?date=YYYY-MM-DD: today's readiness, the factors behind it and the 7-day training
 * load, for the signed-in user. `date` is the user's own today (the server can't know their time
 * zone). This is the rules-only advice; an LLM-written version can build on it later.
 */
adviceRouter.get("/", async (req, res) => {
  const userId = signedInUserId(req);
  const query = adviceQuerySchema.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: "Invalid date", issues: query.error.issues });
    return;
  }

  const inputs = await getReadinessInputs(userId, query.data.date);
  res.json(assessReadiness(inputs, query.data.date));
});

export default adviceRouter;
