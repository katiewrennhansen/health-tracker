import express from "express";
import {
  userIdSchema,
  userInputSchema,
  userPatchSchema,
} from "@health-tracker/shared";
import { getUserData, createUserData, updateUserData } from "../db/users.ts";
import { signedInUserId } from "../middleware/auth.ts";

const usersRouter = express.Router();

usersRouter.get("/", async (req, res) => {
  const userId = signedInUserId(req);
  const entries = await getUserData(userId);
  res.json(entries);
});

usersRouter.post("/", async (req, res) => {
  const userId = signedInUserId(req);
  const parsed = userInputSchema.safeParse(req.body);

  if (!parsed.success) {
    res
      .status(400)
      .json({ error: "Invalid user entry", issues: parsed.error.issues });
    return;
  }

  const newUser = await createUserData(userId, parsed.data);
  res.status(201).json(newUser);
});

usersRouter.patch("/:id", async (req, res) => {
  const userId = signedInUserId(req);
  const id = userIdSchema.safeParse(req.params.id);
  if (!id.success) {
    res.status(400).json({ error: "Invalid ID", issues: id.error.issues });
    return;
  }
  const parsed = userPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res
      .status(400)
      .json({ error: "Invalid user entry", issues: parsed.error.issues });
    return;
  }
  const updated = await updateUserData(userId, id.data, parsed.data);
  if (!updated) {
    res.status(404).json({ error: "User entry not found" });
    return;
  }
  res.json(updated);
});

export default usersRouter;
