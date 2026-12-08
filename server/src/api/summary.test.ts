import { summarySchema } from "@health-tracker/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { app, asUser } from "../test/api.ts";
import { newUserId } from "../test/new-user-id.ts";

vi.mock("@clerk/express", () => import("../test/clerk-mock.ts"));

/** The fixed "today" for these tests. The server checks `date` against the clock, so it's faked. */
const today = "2026-03-10";

beforeEach(() => {
  // Only Date is faked, so the database driver's timers keep working. Noon local time keeps
  // `today` the same calendar day in every time zone the tests might run in.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${today}T12:00:00`));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("GET /api/summary", () => {
  it("returns the signed-in user's average sleep and week in the shared shape", async () => {
    const userId = newUserId();
    const ratings = { mood: 3, energy: 3, soreness: 2, stress: 2 };
    await asUser(userId)
      .post("/api/check-ins")
      .send({ ...ratings, date: today, sleepMinutes: 480 });
    await asUser(userId)
      .post("/api/activities")
      .send({ date: today, type: "run", durationMinutes: 40, effort: 6 });
    // Another user's workout doesn't count.
    await asUser(newUserId())
      .post("/api/activities")
      .send({ date: today, type: "run", durationMinutes: 90, effort: 6 });

    const res = await asUser(userId).get(`/api/summary?date=${today}`);

    expect(res.status).toBe(200);
    const summary = summarySchema.parse(res.body);
    expect(summary.averageSleep).toBe(480);
    expect(summary.week).toMatchObject({ workouts: 1, trainingMinutes: 40 });
    // Rolling 7-day load for the last 28 days: today's is this workout's 40 × 6.
    expect(summary.rollingLoad.days).toHaveLength(28);
    expect(summary.rollingLoad.days.at(-1)).toEqual({
      date: today,
      total: 240,
    });
  });

  it("counts today in the week even before today's check-in", async () => {
    const userId = newUserId();
    await asUser(userId)
      .post("/api/activities")
      .send({ date: today, type: "run", durationMinutes: 25, effort: 4 });

    const res = await asUser(userId).get(`/api/summary?date=${today}`);

    expect(summarySchema.parse(res.body).week).toMatchObject({
      workouts: 1,
      trainingMinutes: 25,
    });
  });

  it("returns 400 without a date", async () => {
    const res = await asUser(newUserId()).get("/api/summary");

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: "Invalid date" });
  });

  it("returns 400 for a date that isn't around today", async () => {
    const res = await asUser(newUserId()).get("/api/summary?date=2026-01-15");

    expect(res.status).toBe(400);
  });

  it("needs a signed-in user", async () => {
    const res = await request(app).get(`/api/summary?date=${today}`);

    expect(res.status).toBe(401);
  });
});
