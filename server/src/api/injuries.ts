import { Router } from "express";
import { signedInUserId } from "../middleware/auth.ts";
import {
  createInjury,
  deleteInjury,
  getAllInjuries,
  updateInjury,
} from "../db/injuries.ts";
import { isCheckViolation } from "../db/errors.ts";
import {
  injuryIdSchema,
  injuryInputSchema,
  injuryPatchSchema,
  listQuerySchema,
} from "@health-tracker/shared";

export const injuriesRouter = Router();

// GET /api/injuries?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD&limit=20&offset=0: one page of the
// signed-in user's injuries, most recent first. All optional. With dates, only injuries that
// overlap the range (including ongoing ones). The page defaults to the first 200.
injuriesRouter.get("/", async (req, res) => {
  const userId = signedInUserId(req);
  const query = listQuerySchema.safeParse(req.query);
  if (!query.success) {
    res
      .status(400)
      .json({ error: "Invalid query", issues: query.error.issues });
    return;
  }
  const injuries = await getAllInjuries(userId, query.data);
  res.json(injuries);
});

injuriesRouter.post("/", async (req, res) => {
  const userId = signedInUserId(req);
  const parsed = injuryInputSchema.safeParse(req.body);

  if (!parsed.success) {
    res
      .status(400)
      .json({ error: "Invalid injury", issues: parsed.error.issues });
    return;
  }

  const injury = await createInjury(userId, parsed.data);
  res.status(201).json(injury);
});

// PATCH /api/injuries/:id: updates only the fields sent, e.g. { endDate } to mark it over.
injuriesRouter.patch("/:id", async (req, res) => {
  const userId = signedInUserId(req);
  const id = injuryIdSchema.safeParse(req.params.id);
  if (!id.success) {
    res.status(400).json({ error: "Invalid ID", issues: id.error.issues });
    return;
  }
  const parsed = injuryPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res
      .status(400)
      .json({ error: "Invalid injury", issues: parsed.error.issues });
    return;
  }

  try {
    const updated = await updateInjury(userId, id.data, parsed.data);
    // Same 404 for unknown IDs and other users' entries, so IDs can't be probed.
    if (!updated) {
      res.status(404).json({ error: "Injury not found" });
      return;
    }
    res.json(updated);
  } catch (err) {
    // An end date before the stored start date (the patch alone can't check that).
    if (isCheckViolation(err, "injuries_dates_check")) {
      res
        .status(400)
        .json({ error: "End date can't be before the start date" });
      return;
    }
    throw err;
  }
});

// DELETE /api/injuries/:id: removes one of the user's injuries.
injuriesRouter.delete("/:id", async (req, res) => {
  const id = injuryIdSchema.safeParse(req.params.id);
  if (!id.success) {
    res.status(400).json({ error: "Invalid ID", issues: id.error.issues });
    return;
  }
  // Same 404 for unknown IDs and other users' injuries, so IDs can't be probed.
  const deleted = await deleteInjury(signedInUserId(req), id.data);
  if (!deleted) {
    res.status(404).json({ error: "Injury not found" });
    return;
  }
  res.status(204).end();
});

export default injuriesRouter;
