import { dailyCheckins } from "./schema.ts";
import { and, desc, eq, isNull, lte, sql } from "drizzle-orm";
import { db } from "./client.ts";
import {
  type CheckInInput,
  type CheckInPatch,
  type ListQuery,
  maxPageSize,
} from "@health-tracker/shared";
import { onDateInRange } from "./date-range.ts";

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

/** A user's check-ins, newest first, optionally only those in `range`. One page: `limit` after skipping `offset` (default: the first 200). */
export const getAllCheckIns = (
  userId: string,
  { limit = maxPageSize, offset = 0, ...range }: Partial<ListQuery> = {},
) => {
  return (
    db
      .select(generateCheckInSelect(dailyCheckins))
      .from(dailyCheckins)
      .where(
        and(
          eq(dailyCheckins.userId, userId),
          ...onDateInRange(dailyCheckins.date, range),
        ),
      )
      // `id` last, so entries that tie on the other columns keep one order and pages never overlap.
      .orderBy(desc(dailyCheckins.date), desc(dailyCheckins.id))
      .limit(limit)
      .offset(offset)
  );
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

/**
 * The user's average sleep per check-in, in whole minutes, across all their check-ins up to `date`
 * (`YYYY-MM-DD`, their today): days without a check-in don't count. Null with none. Both the sleep
 * factor's "usual" (advice) and the summary's `averageSleep` come from here, so they always agree.
 */
export const getAverageSleep = async (userId: string, date: string) => {
  const [row] = await db
    .select({
      averageSleep: sql<
        number | null
      >`round(avg(${dailyCheckins.sleepMinutes}))::int`,
    })
    .from(dailyCheckins)
    .where(
      and(
        eq(dailyCheckins.userId, userId),
        isNull(dailyCheckins.deletedAt),
        lte(dailyCheckins.date, date),
      ),
    );
  return row?.averageSleep ?? null;
};
