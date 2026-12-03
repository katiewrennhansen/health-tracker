import { Router } from "express";
import { signedInUserId } from "../middleware/auth.ts";
import {
  getAllCheckIns,
  createCheckIn,
  oneCheckInPerDay,
  updateCheckIn,
} from "../db/check-ins.ts";
import { isUniqueViolation } from "../db/errors.ts";
import {
  checkInIdSchema,
  checkInInputSchema,
  checkInPatchSchema,
  listQuerySchema,
} from "@health-tracker/shared";

/** Check-ins can be listed, created and edited. There's deliberately no DELETE route. */
const checkInsRouter = Router();

const duplicateDateError = {
  error: "You already have a check-in for that date",
};

// GET /api/check-ins?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD&limit=20&offset=0: one page of the
// signed-in user's check-ins, newest first. All optional. Both dates are optional and inclusive.
// The page defaults to the first 200.
checkInsRouter.get("/", async (req, res) => {
  const userId = signedInUserId(req);
  const query = listQuerySchema.safeParse(req.query);
  if (!query.success) {
    res
      .status(400)
      .json({ error: "Invalid query", issues: query.error.issues });
    return;
  }
  const checkIns = await getAllCheckIns(userId, query.data);
  res.json(checkIns);
});

checkInsRouter.post("/", async (req, res) => {
  const userId = signedInUserId(req);
  const parsed = checkInInputSchema.safeParse(req.body);

  if (!parsed.success) {
    res
      .status(400)
      .json({ error: "Invalid checkin", issues: parsed.error.issues });
    return;
  }

  try {
    const checkIn = await createCheckIn(userId, parsed.data);
    res.status(201).json(checkIn);
  } catch (err) {
    // One check-in per day: a second one for the same date is a conflict, not a server error.
    if (isUniqueViolation(err, oneCheckInPerDay)) {
      res.status(409).json(duplicateDateError);
      return;
    }
    throw err;
  }
});

// PATCH /api/check-ins/:id: updates only the fields sent in the body.
checkInsRouter.patch("/:id", async (req, res) => {
  const userId = signedInUserId(req);
  const id = checkInIdSchema.safeParse(req.params.id);
  if (!id.success) {
    res.status(400).json({ error: "Invalid ID", issues: id.error.issues });
    return;
  }
  const parsed = checkInPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res
      .status(400)
      .json({ error: "Invalid checkin", issues: parsed.error.issues });
    return;
  }

  try {
    const updated = await updateCheckIn(userId, id.data, parsed.data);
    // Same 404 for unknown IDs and other users' check-ins, so IDs can't be probed.
    if (!updated) {
      res.status(404).json({ error: "Check-in not found" });
      return;
    }
    res.json(updated);
  } catch (err) {
    // Moving a check-in onto a date that already has one.
    if (isUniqueViolation(err, oneCheckInPerDay)) {
      res.status(409).json(duplicateDateError);
      return;
    }
    throw err;
  }
});

export default checkInsRouter;
