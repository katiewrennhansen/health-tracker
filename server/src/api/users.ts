import { Router } from "express";
import { userInputSchema } from "@health-tracker/shared";
import { getUser, saveUser } from "../db/users.ts";
import { signedInUserId } from "../middleware/auth.ts";

/**
 * The signed-in user's own profile, at /api/users. There's no ID in the URL: the row is always
 * the one keyed by their Clerk ID, so a user can only ever see or change their own.
 */
const usersRouter = Router();

// GET /api/users: the profile, or null if they haven't saved one yet.
usersRouter.get("/getLoggedInUser", async (req, res) => {
  const userId = signedInUserId(req);
  const user = await getUser(userId);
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

export default usersRouter;
