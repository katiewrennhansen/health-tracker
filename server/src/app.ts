import { clerkMiddleware } from "@clerk/express";
import { sql } from "drizzle-orm";
import express from "express";
import activitiesRouter from "./api/activities.ts";
import adviceRouter from "./api/advice.ts";
import alcoholRouter from "./api/alcohol.ts";
import checkInsRouter from "./api/check-ins.ts";
import illnessesRouter from "./api/illnesses.ts";
import injuriesRouter from "./api/injuries.ts";
import summaryRouter from "./api/summary.ts";
import travelRouter from "./api/travel.ts";
import usersRouter from "./api/users.ts";
import webhooksRouter from "./api/webhooks.ts";
import { db } from "./db/client.ts";
import { requireSignedIn } from "./middleware/auth.ts";
import { apiRateLimit } from "./middleware/rate-limit.ts";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.ts";
import { config } from "./config.ts";

export const createApp = () => {
  const app = express();

  // Clerk's webhooks: public (signature-checked instead of signed in) and read as the raw body, so
  // they're mounted before the JSON parser and the /api auth middleware below.
  app.use("/api/webhooks", webhooksRouter);

  app.use(express.json());

  app.get("/health", async (_req, res) => {
    try {
      await db.execute(sql`select 1`);
      res.json({ status: "ok", database: "ok" });
    } catch (err) {
      console.error("Health check: database unreachable", err);
      res.status(503).json({ status: "error", database: "unreachable" });
    }
  });

  // Everything under /api needs a signed-in user and is rate limited per user; /health stays public.
  // clerkMiddleware() reads CLERK_SECRET_KEY and CLERK_PUBLISHABLE_KEY from server/.env.
  app.use(
    "/api",
    clerkMiddleware({ authorizedParties: config.CLIENT_ORIGINS }),
    requireSignedIn,
    apiRateLimit,
  );
  app.use("/api/users", usersRouter);
  app.use("/api/activities", activitiesRouter);
  app.use("/api/advice", adviceRouter);
  app.use("/api/alcohol", alcoholRouter);
  app.use("/api/check-ins", checkInsRouter);
  app.use("/api/illnesses", illnessesRouter);
  app.use("/api/injuries", injuriesRouter);
  app.use("/api/summary", summaryRouter);
  app.use("/api/travel", travelRouter);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};

/**
 * A ready-made app, for Vercel: its Express preset runs the compiled `app.js`'s default export as a
 * Vercel Function. Local dev (index.ts) and the tests build their own with `createApp()`.
 */
export default createApp();
