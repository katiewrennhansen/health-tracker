import { travel } from "./schema.ts";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "./client.ts";
import {
  type ListQuery,
  type TravelInput,
  type TravelPatch,
  maxPageSize,
} from "@health-tracker/shared";
import { overlapsRange } from "./date-range.ts";

const generateTravelSelect = (t: typeof travel) => ({
  id: t.id,
  startDate: t.startDate,
  endDate: t.endDate,
  destination: t.destination,
  altitudeM: t.altitudeM,
  timeZoneShift: t.timeZoneShift,
  notes: t.notes,
  createdAt: t.createdAt,
  updatedAt: t.updatedAt,
});

const notDeleted = isNull(travel.deletedAt);

/** A user's entries (not deleted), newest first, optionally only those overlapping `range`. One page: `limit` after skipping `offset` (default: the first 200). */
export const getTravel = (
  userId: string,
  { limit = maxPageSize, offset = 0, ...range }: Partial<ListQuery> = {},
) => {
  return (
    db
      .select(generateTravelSelect(travel))
      .from(travel)
      .where(
        and(
          eq(travel.userId, userId),
          notDeleted,
          ...overlapsRange(travel.startDate, travel.endDate, range, {
            endDayCounts: true,
          }),
        ),
      )
      // `id` last, so entries that tie on the other columns keep one order and pages never overlap.
      .orderBy(desc(travel.startDate), desc(travel.createdAt), desc(travel.id))
      .limit(limit)
      .offset(offset)
  );
};

export const createTravel = async (userId: string, travelData: TravelInput) => {
  const [row] = await db
    .insert(travel)
    .values({ userId, ...travelData })
    .returning(generateTravelSelect(travel));

  return row;
};

/** Updates only the fields in `patch`. Returns null if the user has no trip with that ID. */
export const updateTravel = async (
  userId: string,
  id: string,
  patch: TravelPatch,
) => {
  const [row] = await db
    .update(travel)
    .set(patch)
    .where(and(eq(travel.userId, userId), eq(travel.id, id), notDeleted))
    .returning(generateTravelSelect(travel));

  return row ?? null;
};

/** Deletes one of the user's trips. Returns false if the user has no trip with that ID. */
export const deleteTravel = async (
  userId: string,
  id: string,
): Promise<boolean> => {
  const result = await db
    .update(travel)
    .set({ deletedAt: new Date() })
    .where(and(eq(travel.userId, userId), eq(travel.id, id), notDeleted));
  return (result.rowCount ?? 0) > 0;
};
