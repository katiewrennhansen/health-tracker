import { travel } from "./schema.ts";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "./client.ts";
import type { TravelInput, TravelPatch } from "@health-tracker/shared";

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

export const getTravel = (userId: string) => {
  return db
    .select(generateTravelSelect(travel))
    .from(travel)
    .where(and(eq(travel.userId, userId), notDeleted))
    .orderBy(desc(travel.startDate));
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
