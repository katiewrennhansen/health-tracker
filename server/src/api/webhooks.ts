import { verifyWebhook } from "@clerk/express/webhooks";
import express, { Router } from "express";
import { deleteAllUserData } from "../db/users.ts";

/**
 * POST /api/webhooks/clerk: events Clerk sends about users, for changes made outside the app (e.g.
 * a user deleted in the Clerk dashboard). Clerk's requests carry no session, so this route is public
 * and is mounted before the /api auth middleware; instead, every request must carry a valid Clerk
 * (Svix) signature made with CLERK_WEBHOOK_SIGNING_SECRET, or it's rejected with 400.
 *
 * Only `user.deleted` matters: the name and email live in Clerk, so there's nothing to copy on
 * `user.updated`. Clerk delivers at least once and retries until it gets a 2xx, so handling is
 * idempotent (deleting twice is harmless) and failures return 500 to get a retry.
 */
const webhooksRouter = Router();

webhooksRouter.post(
  "/clerk",
  // The signature covers the exact bytes Clerk sent, so read the body raw rather than parsed.
  express.raw({ type: "application/json" }),
  async (req, res) => {
    let event: Awaited<ReturnType<typeof verifyWebhook>>;
    try {
      event = await verifyWebhook(req);
    } catch {
      // Not from Clerk (or tampered with): ignore it, and don't say why.
      res.status(400).json({ error: "Invalid webhook" });
      return;
    }

    if (event.type === "user.deleted" && event.data.id) {
      await deleteAllUserData(event.data.id);
    }
    // Anything else is acknowledged so Clerk doesn't keep retrying it.
    res.json({ received: true });
  },
);

export default webhooksRouter;
