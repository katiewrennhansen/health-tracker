import { db } from "./client.ts";
import { and, desc, eq, isNull } from "drizzle-orm";
import { injuries } from "./schema.ts";
import {
  type InjuryInput,
  type InjuryPatch,
  type ListQuery,
  maxPageSize,
} from "@health-tracker/shared";
import { overlapsRange } from "./date-range.ts";

const generateInjurySelect = (i: typeof injuries) => ({
  id: i.id,
  startDate: i.startDate,
  endDate: i.endDate,
  bodyArea: i.bodyArea,
  severity: i.severity,
  createdAt: i.createdAt,
  updatedAt: i.updatedAt,
});

const notDeleted = isNull(injuries.deletedAt);

/** A user's entries (not deleted), newest first, optionally only those overlapping `range`. One page: `limit` after skipping `offset` (default: the first 200). */
export const getAllInjuries = (
  userId: string,
  { limit = maxPageSize, offset = 0, ...range }: Partial<ListQuery> = {},
) => {
  return (
    db
      .select(generateInjurySelect(injuries))
      .from(injuries)
      .where(
        and(
          eq(injuries.userId, userId),
          notDeleted,
          ...overlapsRange(injuries.startDate, injuries.endDate, range, {
            endDayCounts: false,
          }),
        ),
      )
      // `id` last, so entries that tie on the other columns keep one order and pages never overlap.
      .orderBy(
        desc(injuries.startDate),
        desc(injuries.createdAt),
        desc(injuries.id),
      )
      .limit(limit)
      .offset(offset)
  );
};

export const createInjury = async (userId: string, injuryData: InjuryInput) => {
  const [row] = await db
    .insert(injuries)
    .values({
      userId,
      ...injuryData,
    })
    .returning(generateInjurySelect(injuries));

  return row;
};

/** Updates only the fields in `patch`. Returns null if the user has no injury with that ID. */
export const updateInjury = async (
  userId: string,
  id: string,
  patch: InjuryPatch,
) => {
  const [row] = await db
    .update(injuries)
    .set(patch)
    .where(and(eq(injuries.userId, userId), eq(injuries.id, id), notDeleted))
    .returning(generateInjurySelect(injuries));

  return row ?? null;
};

/** Deletes one of the user's injuries. Returns false if the user has no injury with that ID. */
export const deleteInjury = async (
  userId: string,
  id: string,
): Promise<boolean> => {
  const result = await db
    .update(injuries)
    .set({ deletedAt: new Date() })
    .where(and(eq(injuries.userId, userId), eq(injuries.id, id), notDeleted));
  return (result.rowCount ?? 0) > 0;
};
