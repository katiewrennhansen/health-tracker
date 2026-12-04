import type { UserInput } from "@health-tracker/shared";
import { eq } from "drizzle-orm";
import { db } from "./client.ts";
import {
  activities,
  alcohol,
  dailyAdvice,
  dailyCheckins,
  illnesses,
  injuries,
  travel,
  users,
} from "./schema.ts";

const generateUserSelect = (u: typeof users) => ({
  id: u.id,
  age: u.age,
  heightCm: u.heightCm,
  weightKg: u.weightKg,
  city: u.city,
  state: u.state,
  country: u.country,
  createdAt: u.createdAt,
  updatedAt: u.updatedAt,
});

/** The signed-in user's profile, or null if they haven't saved one yet. */
export const getUser = async (userId: string) => {
  const [row] = await db
    .select(generateUserSelect(users))
    .from(users)
    .where(eq(users.id, userId));

  return row ?? null;
};

/**
 * Saves the user's profile: creates their row if they don't have one, otherwise updates it. One
 * atomic statement keyed on the primary key (their Clerk ID), so even two saves at once can't
 * create a second row.
 */
export const saveUser = async (userId: string, profile: UserInput) => {
  const [row] = await db
    .insert(users)
    .values({ id: userId, ...profile })
    .onConflictDoUpdate({
      target: users.id,
      // `updatedAt` too: `$onUpdate` only runs for UPDATE statements, not this insert's conflict path.
      set: { ...profile, updatedAt: new Date() },
    })
    .returning(generateUserSelect(users));

  if (!row) throw new Error("INSERT ... RETURNING returned no row");
  return row;
};

/**
 * Permanently deletes everything stored for the user (their profile, every log including
 * soft-deleted rows, and their saved advice), in one transaction so it's all or nothing. Used when
 * they delete their account, and when Clerk reports the user deleted. Safe to run again: a second
 * run deletes nothing.
 */
export const deleteAllUserData = (userId: string) =>
  db.transaction(async (tx) => {
    await tx.delete(activities).where(eq(activities.userId, userId));
    await tx.delete(alcohol).where(eq(alcohol.userId, userId));
    await tx.delete(dailyAdvice).where(eq(dailyAdvice.userId, userId));
    await tx.delete(dailyCheckins).where(eq(dailyCheckins.userId, userId));
    await tx.delete(illnesses).where(eq(illnesses.userId, userId));
    await tx.delete(injuries).where(eq(injuries.userId, userId));
    await tx.delete(travel).where(eq(travel.userId, userId));
    await tx.delete(users).where(eq(users.id, userId));
  });
