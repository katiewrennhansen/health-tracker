import { illnesses } from "./schema.ts";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "./client.ts";
import {
  type IllnessInput,
  type IllnessPatch,
  type ListQuery,
  maxPageSize,
} from "@health-tracker/shared";
import { overlapsRange } from "./date-range.ts";

const generateIllnessSelect = (i: typeof illnesses) => ({
  id: i.id,
  startDate: i.startDate,
  endDate: i.endDate,
  severity: i.severity,
  symptoms: i.symptoms,
  createdAt: i.createdAt,
  updatedAt: i.updatedAt,
});

const notDeleted = isNull(illnesses.deletedAt);

/** A user's entries (not deleted), newest first, optionally only those overlapping `range`. One page: `limit` after skipping `offset` (default: the first 200). */
export const getIllnesses = (
  userId: string,
  { limit = maxPageSize, offset = 0, ...range }: Partial<ListQuery> = {},
) => {
  return (
    db
      .select(generateIllnessSelect(illnesses))
      .from(illnesses)
      .where(
        and(
          eq(illnesses.userId, userId),
          notDeleted,
          ...overlapsRange(illnesses.startDate, illnesses.endDate, range, {
            endDayCounts: false,
          }),
        ),
      )
      // `id` last, so entries that tie on the other columns keep one order and pages never overlap.
      .orderBy(
        desc(illnesses.startDate),
        desc(illnesses.createdAt),
        desc(illnesses.id),
      )
      .limit(limit)
      .offset(offset)
  );
};

export const createIllness = async (
  userId: string,
  illnessData: IllnessInput,
) => {
  const [row] = await db
    .insert(illnesses)
    .values({ userId, ...illnessData })
    .returning(generateIllnessSelect(illnesses));

  return row;
};

/** Updates only the fields in `patch`. Returns null if the user has no illness with that ID. */
export const updateIllness = async (
  userId: string,
  id: string,
  patch: IllnessPatch,
) => {
  const [row] = await db
    .update(illnesses)
    .set(patch)
    .where(and(eq(illnesses.userId, userId), eq(illnesses.id, id), notDeleted))
    .returning(generateIllnessSelect(illnesses));

  return row ?? null;
};

/** Deletes one of the user's illnesses. Returns false if the user has no illness with that ID. */
export const deleteIllness = async (
  userId: string,
  id: string,
): Promise<boolean> => {
  const result = await db
    .update(illnesses)
    .set({ deletedAt: new Date() })
    .where(and(eq(illnesses.userId, userId), eq(illnesses.id, id), notDeleted));
  return (result.rowCount ?? 0) > 0;
};
