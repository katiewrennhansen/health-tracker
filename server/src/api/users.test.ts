import { type UserInput, userSchema } from "@health-tracker/shared";
import { describe, expect, it, vi } from "vitest";
import { asUser } from "../test/api.ts";
import { newUserId } from "../test/new-user-id.ts";

vi.mock("@clerk/express", () => import("../test/clerk-mock.ts"));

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
      .send({ ...profile, firstName: "Alex" });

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
      .send({ ...profile, firstName: "Samantha" });

    expect(created.status).toBe(200);
    expect(userSchema.parse(created.body)).toMatchObject(profile);
    expect(updated.status).toBe(200);
    expect(
      userSchema.parse((await user.get("/api/users/getLoggedInUser")).body),
    ).toMatchObject({ ...profile, firstName: "Samantha" });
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

  it("saves a profile without an email", async () => {
    const res = await asUser(newUserId())
      .put("/api/users")
      .send({ ...profile, email: null });

    expect(res.status).toBe(200);
    expect(userSchema.parse(res.body).email).toBeNull();
  });

  it("returns 400 for an email that isn't valid", async () => {
    const res = await asUser(newUserId())
      .put("/api/users")
      .send({ ...profile, email: "not-an-email" });

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      issues: [expect.objectContaining({ path: ["email"] })],
    });
  });
});
