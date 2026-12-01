import { users } from "./schema.ts";
import { and, eq } from "drizzle-orm";
import { db } from "./client.ts";
import type { UserInput, UserPatch } from "@health-tracker/shared";

const generateUserSelect = (u: typeof users) => ({
  id: u.id,
  name: u.name,
  age: u.age,
  heightCm: u.heightCm,
  weightKg: u.weightKg,
  createdAt: u.createdAt,
  updatedAt: u.updatedAt,
});

export const getUserData = (userId: string) => {
  return db
    .select(generateUserSelect(users))
    .from(users)
    .where(eq(users.id, userId));
};

export const createUserData = async (userId: string, userData: UserInput) => {
  const [row] = await db
    .insert(users)
    .values({ id: userId, ...userData })
    .returning(generateUserSelect(users));

  return row ?? null;
};

export const updateUserData = async (
  userId: string,
  id: string,
  patch: UserPatch,
) => {
  const [row] = await db
    .update(users)
    .set({ ...patch, updatedAt: new Date() })
    .where(and(eq(users.id, userId)))
    .returning(generateUserSelect(users));

  return row ?? null;
};
