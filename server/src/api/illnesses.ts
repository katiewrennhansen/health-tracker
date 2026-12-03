import { Router } from "express";
import { signedInUserId } from "../middleware/auth.ts";
import {
  createIllness,
  deleteIllness,
  getIllnesses,
  updateIllness,
} from "../db/illnesses.ts";
import { isCheckViolation } from "../db/errors.ts";
import {
  illnessIdSchema,
  illnessInputSchema,
  illnessPatchSchema,
  listQuerySchema,
} from "@health-tracker/shared";

const illnessesRouter = Router();

// GET /api/illnesses?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD&limit=20&offset=0: one page of the
// signed-in user's illnesses, most recent first. All optional. With dates, only illnesses that
// overlap the range (including ongoing ones). The page defaults to the first 200.
illnessesRouter.get("/", async (req, res) => {
  const userId = signedInUserId(req);
  const query = listQuerySchema.safeParse(req.query);
  if (!query.success) {
    res
      .status(400)
      .json({ error: "Invalid query", issues: query.error.issues });
    return;
  }
  const illnesses = await getIllnesses(userId, query.data);
  res.json(illnesses);
});

illnessesRouter.post("/", async (req, res) => {
  const userId = signedInUserId(req);
  const parsed = illnessInputSchema.safeParse(req.body);

  if (!parsed.success) {
    res
      .status(400)
      .json({ error: "Invalid illness", issues: parsed.error.issues });
    return;
  }

  const illness = await createIllness(userId, parsed.data);
  res.status(201).json(illness);
});

// PATCH /api/illnesses/:id: updates only the fields sent, e.g. { endDate } to mark it over.
illnessesRouter.patch("/:id", async (req, res) => {
  const userId = signedInUserId(req);
  const id = illnessIdSchema.safeParse(req.params.id);
  if (!id.success) {
    res.status(400).json({ error: "Invalid ID", issues: id.error.issues });
    return;
  }
  const parsed = illnessPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res
      .status(400)
      .json({ error: "Invalid illness", issues: parsed.error.issues });
    return;
  }

  try {
    const updated = await updateIllness(userId, id.data, parsed.data);
    // Same 404 for unknown IDs and other users' entries, so IDs can't be probed.
    if (!updated) {
      res.status(404).json({ error: "Illness not found" });
      return;
    }
    res.json(updated);
  } catch (err) {
    // An end date before the stored start date (the patch alone can't check that).
    if (isCheckViolation(err, "illnesses_dates_check")) {
      res
        .status(400)
        .json({ error: "End date can't be before the start date" });
      return;
    }
    throw err;
  }
});

// DELETE /api/illnesses/:id: removes one of the user's illnesses.
illnessesRouter.delete("/:id", async (req, res) => {
  const id = illnessIdSchema.safeParse(req.params.id);
  if (!id.success) {
    res.status(400).json({ error: "Invalid ID", issues: id.error.issues });
    return;
  }
  // Same 404 for unknown IDs and other users' illnesses, so IDs can't be probed.
  const deleted = await deleteIllness(signedInUserId(req), id.data);
  if (!deleted) {
    res.status(404).json({ error: "Illness not found" });
    return;
  }
  res.status(204).end();
});

export default illnessesRouter;
