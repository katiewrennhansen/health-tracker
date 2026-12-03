import { Router } from "express";
import { signedInUserId } from "../middleware/auth.ts";
import {
  createAlcohol,
  deleteAlcohol,
  getAlcohol,
  updateAlcohol,
} from "../db/alcohol.ts";
import {
  alcoholIdSchema,
  alcoholInputSchema,
  alcoholPatchSchema,
  listQuerySchema,
} from "@health-tracker/shared";

const alcoholRouter = Router();

// GET /api/alcohol?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD&limit=20&offset=0: one page of the
// signed-in user's alcohol entries, newest first. All optional. Both dates are optional and
// inclusive. The page defaults to the first 200.
alcoholRouter.get("/", async (req, res) => {
  const userId = signedInUserId(req);
  const query = listQuerySchema.safeParse(req.query);
  if (!query.success) {
    res
      .status(400)
      .json({ error: "Invalid query", issues: query.error.issues });
    return;
  }
  const entries = await getAlcohol(userId, query.data);
  res.json(entries);
});

alcoholRouter.post("/", async (req, res) => {
  const userId = signedInUserId(req);
  const parsed = alcoholInputSchema.safeParse(req.body);

  if (!parsed.success) {
    res
      .status(400)
      .json({ error: "Invalid alcohol entry", issues: parsed.error.issues });
    return;
  }

  const entry = await createAlcohol(userId, parsed.data);
  res.status(201).json(entry);
});

// PATCH /api/alcohol/:id: updates only the fields sent in the body.
alcoholRouter.patch("/:id", async (req, res) => {
  const userId = signedInUserId(req);
  const id = alcoholIdSchema.safeParse(req.params.id);
  if (!id.success) {
    res.status(400).json({ error: "Invalid ID", issues: id.error.issues });
    return;
  }
  const parsed = alcoholPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res
      .status(400)
      .json({ error: "Invalid alcohol entry", issues: parsed.error.issues });
    return;
  }
  const updated = await updateAlcohol(userId, id.data, parsed.data);
  // Same 404 for unknown IDs and other users' entries, so IDs can't be probed.
  if (!updated) {
    res.status(404).json({ error: "Alcohol entry not found" });
    return;
  }
  res.json(updated);
});

// DELETE /api/alcohol/:id: removes one of the user's alcohol entries.
alcoholRouter.delete("/:id", async (req, res) => {
  const id = alcoholIdSchema.safeParse(req.params.id);
  if (!id.success) {
    res.status(400).json({ error: "Invalid ID", issues: id.error.issues });
    return;
  }
  const deleted = await deleteAlcohol(signedInUserId(req), id.data);
  if (!deleted) {
    res.status(404).json({ error: "Alcohol entry not found" });
    return;
  }
  res.status(204).end();
});

export default alcoholRouter;
