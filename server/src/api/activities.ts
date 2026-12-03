import { Router } from "express";
import {
  getActivities,
  createActivity,
  updateActivity,
  deleteActivity,
} from "../db/activities.ts";
import { signedInUserId } from "../middleware/auth.ts";
import {
  activityIdSchema,
  activityInputSchema,
  activityListQuerySchema,
  activityPatchSchema,
} from "@health-tracker/shared";

const activitiesRouter = Router();

// GET /api/activities?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD&limit=20&offset=0: one page of the
// signed-in user's activities, newest first. All optional: the dates are inclusive, and the page
// defaults to the first 200.
activitiesRouter.get("/", async (req, res) => {
  const userId = signedInUserId(req);
  const query = activityListQuerySchema.safeParse(req.query);
  if (!query.success) {
    res
      .status(400)
      .json({ error: "Invalid query", issues: query.error.issues });
    return;
  }
  const activities = await getActivities(userId, query.data);
  res.json(activities);
});

activitiesRouter.post("/", async (req, res) => {
  const userId = signedInUserId(req);
  const parsed = activityInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res
      .status(400)
      .json({ error: "Invalid activity", issues: parsed.error.issues });
    return;
  }
  const activity = await createActivity(userId, parsed.data);
  res.status(201).json(activity);
});

// PATCH /api/activities/:id: updates only the fields sent in the body.
activitiesRouter.patch("/:id", async (req, res) => {
  const userId = signedInUserId(req);
  const id = activityIdSchema.safeParse(req.params.id);
  if (!id.success) {
    res.status(400).json({ error: "Invalid ID", issues: id.error.issues });
    return;
  }
  const parsed = activityPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res
      .status(400)
      .json({ error: "Invalid activity", issues: parsed.error.issues });
    return;
  }
  const updated = await updateActivity(userId, id.data, parsed.data);
  if (!updated) {
    res.status(404).json({ error: "Activity not found" });
    return;
  }
  res.json(updated);
});

activitiesRouter.delete("/:id", async (req, res) => {
  const id = activityIdSchema.safeParse(req.params.id);
  if (!id.success) {
    res.status(400).json({ error: "Invalid ID", issues: id.error.issues });
    return;
  }
  // Same 404 for unknown IDs and other users' activities, so IDs can't be probed.
  const deleted = await deleteActivity(signedInUserId(req), id.data);
  if (!deleted) {
    res.status(404).json({ error: "Activity not found" });
    return;
  }
  res.status(204).end();
});

export default activitiesRouter;
