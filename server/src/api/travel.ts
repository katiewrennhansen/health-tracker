import { Router } from "express";
import { signedInUserId } from "../middleware/auth.ts";
import {
  createTravel,
  deleteTravel,
  getTravel,
  updateTravel,
} from "../db/travel.ts";
import { isCheckViolation } from "../db/errors.ts";
import {
  listQuerySchema,
  travelIdSchema,
  travelInputSchema,
  travelPatchSchema,
} from "@health-tracker/shared";

const travelRouter = Router();

// GET /api/travel?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD&limit=20&offset=0: one page of the
// signed-in user's trips, most recent first. All optional. With dates, only trips that overlap the
// range. The page defaults to the first 200.
travelRouter.get("/", async (req, res) => {
  const userId = signedInUserId(req);
  const query = listQuerySchema.safeParse(req.query);
  if (!query.success) {
    res
      .status(400)
      .json({ error: "Invalid query", issues: query.error.issues });
    return;
  }
  const trips = await getTravel(userId, query.data);
  res.json(trips);
});

travelRouter.post("/", async (req, res) => {
  const userId = signedInUserId(req);
  const parsed = travelInputSchema.safeParse(req.body);

  if (!parsed.success) {
    res
      .status(400)
      .json({ error: "Invalid trip", issues: parsed.error.issues });
    return;
  }

  const trip = await createTravel(userId, parsed.data);
  res.status(201).json(trip);
});

// PATCH /api/travel/:id: updates only the fields sent in the body.
travelRouter.patch("/:id", async (req, res) => {
  const userId = signedInUserId(req);
  const id = travelIdSchema.safeParse(req.params.id);
  if (!id.success) {
    res.status(400).json({ error: "Invalid ID", issues: id.error.issues });
    return;
  }
  const parsed = travelPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res
      .status(400)
      .json({ error: "Invalid trip", issues: parsed.error.issues });
    return;
  }

  try {
    const updated = await updateTravel(userId, id.data, parsed.data);
    // Same 404 for unknown IDs and other users' trips, so IDs can't be probed.
    if (!updated) {
      res.status(404).json({ error: "Trip not found" });
      return;
    }
    res.json(updated);
  } catch (err) {
    // A return date before the stored leaving date (the patch alone can't check that).
    if (isCheckViolation(err, "travel_dates_check")) {
      res
        .status(400)
        .json({ error: "Return date can't be before the leaving date" });
      return;
    }
    throw err;
  }
});

// DELETE /api/travel/:id: removes one of the user's trips.
travelRouter.delete("/:id", async (req, res) => {
  const id = travelIdSchema.safeParse(req.params.id);
  if (!id.success) {
    res.status(400).json({ error: "Invalid ID", issues: id.error.issues });
    return;
  }
  const deleted = await deleteTravel(signedInUserId(req), id.data);
  if (!deleted) {
    res.status(404).json({ error: "Trip not found" });
    return;
  }
  res.status(204).end();
});

export default travelRouter;
