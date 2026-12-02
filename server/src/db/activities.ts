import type { ActivityInput, ActivityPatch } from "@health-tracker/shared";
import type { z } from "zod";
import { and, desc, eq, gte, isNull, lte, type SQL } from "drizzle-orm";
import { db } from "./client.ts";
import { activities } from "./schema.ts";
import type { activityQuerySchema } from "../api/activities.ts";

export type DateRangeQuery = z.infer<typeof activityQuerySchema>;

const generateActivitySelect = (a: typeof activities) => ({
  id: a.id,
  date: a.date,
  type: a.type,
  durationMinutes: a.durationMinutes,
  effort: a.effort,
  createdAt: a.createdAt,
});

/** Workouts the user hasn't deleted. Every query below includes this. */
const notDeleted = isNull(activities.deletedAt);

/**
 * A user's activities (not deleted), newest first. `startDate` and `endDate` are inclusive and
 * each optional; leave both out for every activity.
 */
export const getActivities = (
  userId: string,
  { startDate, endDate }: DateRangeQuery = {},
) => {
  const filters: SQL[] = [];
  if (startDate) filters.push(gte(activities.date, startDate));
  if (endDate) filters.push(lte(activities.date, endDate));

  return db
    .select(generateActivitySelect(activities))
    .from(activities)
    .where(and(eq(activities.userId, userId), notDeleted, ...filters))
    .orderBy(desc(activities.date), desc(activities.createdAt));
};

export const createActivity = async (userId: string, input: ActivityInput) => {
  const [row] = await db
    .insert(activities)
    .values({ userId, ...input })
    .returning(generateActivitySelect(activities));

  if (!row) throw new Error("INSERT ... RETURNING returned no row");
  return row;
};

/**
 * Updates only the fields in `patch`. Returns null if the user has no activity with that ID, or it
 * has been deleted.
 */
export const updateActivity = async (
  userId: string,
  id: string,
  patch: ActivityPatch,
) => {
  const [row] = await db
    .update(activities)
    .set(patch)
    .where(
      and(eq(activities.userId, userId), eq(activities.id, id), notDeleted),
    )
    .returning(generateActivitySelect(activities));

  return row ?? null;
};

/**
 * Soft-deletes one of the user's activities: sets `deletedAt` to now and keeps the row. Returns
 * false if the user has no activity with that ID, or it was already deleted.
 */
export const deleteActivity = async (
  userId: string,
  id: string,
): Promise<boolean> => {
  const result = await db
    .update(activities)
    .set({ deletedAt: new Date() })
    .where(
      and(eq(activities.userId, userId), eq(activities.id, id), notDeleted),
    );
  return (result.rowCount ?? 0) > 0;
};
