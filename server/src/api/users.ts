import { clerkClient } from "@clerk/express";
import { Router } from "express";
import { userInputSchema } from "@health-tracker/shared";
import { deleteAllUserData, getUser, saveUser } from "../db/users.ts";
import {
  requireRecentVerification,
  signedInUserId,
} from "../middleware/auth.ts";
import { accountRateLimit } from "../middleware/rate-limit.ts";

/**
 * The signed-in user's own account, at /api/users. There's no ID in the URL: everything is keyed
 * by their Clerk ID from the verified session, so a user can only ever see or change their own.
 *
 * Only app data is stored here (age, height, weight, location). Clerk owns the sign-in details
 * (name, email, password); the browser reads and changes those with Clerk directly.
 */
const usersRouter = Router();

// GET /api/users/getLoggedInUser: the profile, or null if they haven't saved one yet.
usersRouter.get("/getLoggedInUser", async (req, res) => {
  const user = await getUser(signedInUserId(req));
  res.json(user);
});

// PUT /api/users: saves the whole profile, creating the row the first time.
usersRouter.put("/", async (req, res) => {
  const parsed = userInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res
      .status(400)
      .json({ error: "Invalid profile", issues: parsed.error.issues });
    return;
  }

  const user = await saveUser(signedInUserId(req), parsed.data);
  res.json(user);
});

// DELETE /api/users: permanently deletes the account. Needs a recent verification (the client's
// useReverification prompts for it). Our data goes first: if that fails, nothing is deleted and the
// user can try again; if Clerk then fails, they can still sign in to retry.
usersRouter.delete(
  "/",
  requireRecentVerification,
  accountRateLimit,
  async (req, res) => {
    const userId = signedInUserId(req);
    await deleteAllUserData(userId);
    await clerkClient.users.deleteUser(userId);
    // JSON rather than a 204: useReverification reads the response body.
    res.json({ deleted: true });
  },
);

export default usersRouter;
