import { type UserInput, userSchema } from "@health-tracker/shared";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createActivity, getActivities } from "../db/activities.ts";
import { getUser } from "../db/users.ts";
import { asUser } from "../test/api.ts";
import { clerkClient } from "../test/clerk-mock.ts";
import { newUserId } from "../test/new-user-id.ts";

vi.mock("@clerk/express", () => import("../test/clerk-mock.ts"));

const profile: UserInput = {
  age: 34,
  heightCm: 172.5,
  weightKg: 68.2,
  city: null,
  state: null,
  country: null,
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/users/getLoggedInUser", () => {
  it("returns null before the user has saved a profile", async () => {
    const res = await asUser(newUserId()).get("/api/users/getLoggedInUser");

    expect(res.status).toBe(200);
    expect(res.body).toBeNull();
  });

  it("returns the signed-in user's own profile, not anyone else's", async () => {
    const userId = newUserId();
    await asUser(userId).put("/api/users").send(profile);
    await asUser(newUserId())
      .put("/api/users")
      .send({ ...profile, age: 50 });

    const res = await asUser(userId).get("/api/users/getLoggedInUser");

    expect(userSchema.parse(res.body)).toMatchObject(profile);
  });
});

describe("PUT /api/users", () => {
  it("creates the profile the first time, then replaces it", async () => {
    const user = asUser(newUserId());

    const created = await user.put("/api/users").send(profile);
    const updated = await user
      .put("/api/users")
      .send({ ...profile, city: "Denver" });

    expect(created.status).toBe(200);
    expect(userSchema.parse(created.body)).toMatchObject(profile);
    expect(updated.status).toBe(200);
    expect(
      userSchema.parse((await user.get("/api/users/getLoggedInUser")).body),
    ).toMatchObject({ ...profile, city: "Denver" });
  });

  it.each([
    ["a name", { firstName: "Sam" }],
    ["an email", { email: "someone@else.com" }],
  ])("rejects %s in the body: those live in Clerk", async (_case, extra) => {
    const res = await asUser(newUserId())
      .put("/api/users")
      .send({ ...profile, ...extra });

    expect(res.status).toBe(400);
  });

  it("returns 400 with field issues for an invalid body", async () => {
    const res = await asUser(newUserId())
      .put("/api/users")
      .send({ ...profile, age: -1 });

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      error: "Invalid profile",
      issues: [expect.objectContaining({ path: ["age"] })],
    });
  });
});

describe("DELETE /api/users", () => {
  it("asks for reverification (403 in Clerk's format) without a recent one, and deletes nothing", async () => {
    const userId = newUserId();
    await asUser(userId).put("/api/users").send(profile);

    const res = await asUser(userId).delete("/api/users");

    expect(res.status).toBe(403);
    expect(res.body).toEqual({
      clerk_error: {
        type: "forbidden",
        reason: "reverification-error",
        metadata: { reverification: "strict" },
      },
    });
    expect(await getUser(userId)).not.toBeNull();
    expect(clerkClient.users.deleteUser).not.toHaveBeenCalled();
  });

  it("deletes the user's data and their Clerk account after reverification", async () => {
    const userId = newUserId();
    await asUser(userId).put("/api/users").send(profile);
    await createActivity(userId, {
      date: "2026-03-10",
      type: "run",
      durationMinutes: 30,
      effort: 5,
    });

    const res = await asUser(userId, { reverified: true }).delete("/api/users");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ deleted: true });
    expect(await getUser(userId)).toBeNull();
    expect(await getActivities(userId)).toEqual([]);
    expect(clerkClient.users.deleteUser).toHaveBeenCalledWith(userId);
  });

  it("only ever deletes the signed-in user", async () => {
    const other = newUserId();
    await asUser(other).put("/api/users").send(profile);

    await asUser(newUserId(), { reverified: true }).delete("/api/users");

    expect(await getUser(other)).not.toBeNull();
    expect(clerkClient.users.deleteUser).not.toHaveBeenCalledWith(other);
  });
});
