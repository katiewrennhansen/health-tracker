import type { UserInput } from "@health-tracker/shared";
import { eq } from "drizzle-orm";
import { db } from "./client.ts";
import { users } from "./schema.ts";

const generateUserSelect = (u: typeof users) => ({
  id: u.id,
  firstName: u.firstName,
  lastName: u.lastName,
  email: u.email,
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
