import { dailyCheckins } from "./schema.ts";
import { and, desc, eq } from "drizzle-orm";
import { db } from "./client.ts";
import type { CheckInInput, CheckInPatch } from "@health-tracker/shared";

/** The unique constraint allowing one check-in per user per day. */
export const oneCheckInPerDay = "daily_checkins_user_date_unique";

const generateCheckInSelect = (a: typeof dailyCheckins) => ({
  id: a.id,
  date: a.date,
  sleepMinutes: a.sleepMinutes,
  mood: a.mood,
  energy: a.energy,
  soreness: a.soreness,
  stress: a.stress,
  createdAt: a.createdAt,
  updatedAt: a.updatedAt,
});

export const getAllCheckIns = (userId: string) => {
  return db
    .select(generateCheckInSelect(dailyCheckins))
    .from(dailyCheckins)
    .where(eq(dailyCheckins.userId, userId))
    .orderBy(desc(dailyCheckins.date));
};

export const createCheckIn = async (
  userId: string,
  checkInData: CheckInInput,
) => {
  const [row] = await db
    .insert(dailyCheckins)
    .values({ userId, ...checkInData })
    .returning(generateCheckInSelect(dailyCheckins));

  return row;
};

/** Updates only the fields in `patch`. Returns null if the user has no check-in with that ID. */
export const updateCheckIn = async (
  userId: string,
  id: string,
  patch: CheckInPatch,
) => {
  const [row] = await db
    .update(dailyCheckins)
    .set(patch)
    .where(and(eq(dailyCheckins.userId, userId), eq(dailyCheckins.id, id)))
    .returning(generateCheckInSelect(dailyCheckins));

  return row ?? null;
};
