import { alcohol } from "./schema.ts";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "./client.ts";
import {
  type AlcoholInput,
  type AlcoholPatch,
  type ListQuery,
  maxPageSize,
} from "@health-tracker/shared";
import { onDateInRange } from "./date-range.ts";

const generateAlcoholSelect = (a: typeof alcohol) => ({
  id: a.id,
  date: a.date,
  drinks: a.drinks,
  createdAt: a.createdAt,
  updatedAt: a.updatedAt,
});

const notDeleted = isNull(alcohol.deletedAt);

/** A user's alcohol entries (not deleted), newest first, optionally only those in `range`. One page: `limit` after skipping `offset` (default: the first 200). */
export const getAlcohol = (
  userId: string,
  { limit = maxPageSize, offset = 0, ...range }: Partial<ListQuery> = {},
) => {
  return (
    db
      .select(generateAlcoholSelect(alcohol))
      .from(alcohol)
      .where(
        and(
          eq(alcohol.userId, userId),
          notDeleted,
          ...onDateInRange(alcohol.date, range),
        ),
      )
      // `id` last, so entries that tie on the other columns keep one order and pages never overlap.
      .orderBy(desc(alcohol.date), desc(alcohol.createdAt), desc(alcohol.id))
      .limit(limit)
      .offset(offset)
  );
};

export const createAlcohol = async (
  userId: string,
  alcoholData: AlcoholInput,
) => {
  const [row] = await db
    .insert(alcohol)
    .values({ userId, ...alcoholData })
    .returning(generateAlcoholSelect(alcohol));

  return row;
};

/** Updates only the fields in `patch`. Returns null if the user has no entry with that ID. */
export const updateAlcohol = async (
  userId: string,
  id: string,
  patch: AlcoholPatch,
) => {
  const [row] = await db
    .update(alcohol)
    .set(patch)
    .where(and(eq(alcohol.userId, userId), eq(alcohol.id, id), notDeleted))
    .returning(generateAlcoholSelect(alcohol));
  return row ?? null;
};

/** Deletes one of the user's alcohol entries. Returns false if the user has no entry with that ID. */
export const deleteAlcohol = async (
  userId: string,
  id: string,
): Promise<boolean> => {
  const result = await db
    .update(alcohol)
    .set({ deletedAt: new Date() })
    .where(and(eq(alcohol.userId, userId), eq(alcohol.id, id), notDeleted));
  return (result.rowCount ?? 0) > 0;
};
