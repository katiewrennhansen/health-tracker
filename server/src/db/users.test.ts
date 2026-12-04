import type { UserInput } from "@health-tracker/shared";
import { describe, expect, it } from "vitest";
import { newUserId } from "../test/new-user-id.ts";
import { getUser, saveUser } from "./users.ts";

const profile: UserInput = {
  firstName: "Sam",
  lastName: "Lee",
  email: "sam@example.com",
  age: 34,
  heightCm: 172.5,
  weightKg: 68.2,
  city: null,
  state: null,
  country: null,
};

describe("getUser", () => {
  it("returns null before the user has saved a profile", async () => {
    expect(await getUser(newUserId())).toBeNull();
  });

  it("returns the saved profile, keyed by the user's ID", async () => {
    const userId = newUserId();
    await saveUser(userId, profile);

    expect(await getUser(userId)).toEqual({
      id: userId,
      ...profile,
      createdAt: expect.any(Date) as Date,
      updatedAt: expect.any(Date) as Date,
    });
  });
});

describe("saveUser", () => {
  it("creates the profile on first save, keeping decimal height and weight", async () => {
    const userId = newUserId();

    const saved = await saveUser(userId, profile);

    expect(saved).toMatchObject({ id: userId, ...profile });
  });

  it("updates the same row on later saves and keeps createdAt", async () => {
    const userId = newUserId();
    const first = await saveUser(userId, profile);

    const second = await saveUser(userId, {
      ...profile,
      firstName: "Samantha",
      age: null,
    });

    expect(second).toEqual({
      ...first,
      firstName: "Samantha",
      age: null,
      updatedAt: expect.any(Date) as Date,
    });
    // Both saves can land in the same millisecond, so only check it didn't go backwards.
    expect(second.updatedAt.getTime()).toBeGreaterThanOrEqual(
      first.updatedAt.getTime(),
    );
  });

  it("handles two saves at once without failing or creating a second row", async () => {
    const userId = newUserId();

    await Promise.all([
      saveUser(userId, { ...profile, firstName: "A" }),
      saveUser(userId, { ...profile, firstName: "B" }),
    ]);

    const saved = await getUser(userId);
    expect(["A", "B"]).toContain(saved?.firstName);
  });

  it("does not touch other users' profiles", async () => {
    const other = newUserId();
    await saveUser(other, profile);

    await saveUser(newUserId(), { ...profile, firstName: "Someone else" });

    expect(await getUser(other)).toMatchObject({ firstName: "Sam" });
  });
});
