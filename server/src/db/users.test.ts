import type { UserInput } from "@health-tracker/shared";
import { describe, expect, it } from "vitest";
import { newUserId } from "../test/new-user-id.ts";
import { createActivity, getActivities } from "./activities.ts";
import { getSavedAdvice, saveAdvice } from "./advice.ts";
import { createAlcohol, getAlcohol } from "./alcohol.ts";
import { deleteAllUserData, getUser, saveUser } from "./users.ts";

const profile: UserInput = {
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

    const second = await saveUser(userId, { ...profile, age: null });

    expect(second).toEqual({
      ...first,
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
      saveUser(userId, { ...profile, age: 20 }),
      saveUser(userId, { ...profile, age: 21 }),
    ]);

    const saved = await getUser(userId);
    expect([20, 21]).toContain(saved?.age);
  });

  it("does not touch other users' profiles", async () => {
    const other = newUserId();
    await saveUser(other, profile);

    await saveUser(newUserId(), { ...profile, age: 50 });

    expect(await getUser(other)).toMatchObject({ age: 34 });
  });
});

describe("deleteAllUserData", () => {
  it("deletes the user's profile and logs, and only theirs", async () => {
    const userId = newUserId();
    const other = newUserId();
    for (const id of [userId, other]) {
      await saveUser(id, profile);
      await createActivity(id, {
        date: "2026-03-10",
        type: "run",
        durationMinutes: 30,
        effort: 5,
      });
      await createAlcohol(id, { date: "2026-03-10", drinks: 2 });
      await saveAdvice(id, "2026-03-10", {
        signalsHash: "abc",
        source: "llm",
        headline: "Good to go",
        summary: "Nothing is holding you back.",
        suggestedSession: "45 min run, effort 7 out of 10",
      });
    }

    await deleteAllUserData(userId);

    expect(await getUser(userId)).toBeNull();
    expect(await getActivities(userId)).toEqual([]);
    expect(await getAlcohol(userId)).toEqual([]);
    expect(await getSavedAdvice(userId, "2026-03-10")).toBeNull();
    expect(await getUser(other)).not.toBeNull();
    expect(await getSavedAdvice(other, "2026-03-10")).not.toBeNull();
    expect(await getActivities(other)).toHaveLength(1);
  });

  it("is safe to run again, e.g. for a repeated webhook", async () => {
    const userId = newUserId();
    await saveUser(userId, profile);

    await deleteAllUserData(userId);
    await deleteAllUserData(userId);

    expect(await getUser(userId)).toBeNull();
  });
});
