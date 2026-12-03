import { randomUUID } from "node:crypto";
import {
  type CheckInInput,
  checkInListSchema,
  checkInSchema,
} from "@health-tracker/shared";
import { describe, expect, it, vi } from "vitest";
import { asUser } from "../test/api.ts";
import { newUserId } from "../test/new-user-id.ts";

vi.mock("@clerk/express", () => import("../test/clerk-mock.ts"));

const checkIn: CheckInInput = {
  date: "2026-03-10",
  sleepMinutes: 450,
  mood: 4,
  energy: 3,
  soreness: 2,
  stress: 3,
};

/** Creates a check-in through the API and returns it. */
const create = async (userId: string, input: CheckInInput = checkIn) => {
  const res = await asUser(userId).post("/api/check-ins").send(input);
  return checkInSchema.parse(res.body);
};

describe("GET /api/check-ins", () => {
  it("returns only the signed-in user's check-ins", async () => {
    const userId = newUserId();
    const mine = await create(userId);
    await create(newUserId());

    const res = await asUser(userId).get("/api/check-ins");

    expect(res.status).toBe(200);
    expect(checkInListSchema.parse(res.body)).toEqual([mine]);
  });
});

describe("POST /api/check-ins", () => {
  it("saves the check-in and returns 201", async () => {
    const res = await asUser(newUserId()).post("/api/check-ins").send(checkIn);

    expect(res.status).toBe(201);
    expect(checkInSchema.parse(res.body)).toMatchObject(checkIn);
  });

  it("returns 400 with field issues for an invalid body", async () => {
    const res = await asUser(newUserId())
      .post("/api/check-ins")
      .send({ ...checkIn, mood: 6 });

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      error: "Invalid checkin",
      issues: [expect.objectContaining({ path: ["mood"] })],
    });
  });

  it("returns 409 for a second check-in on the same date", async () => {
    const userId = newUserId();
    await create(userId);

    const res = await asUser(userId).post("/api/check-ins").send(checkIn);

    expect(res.status).toBe(409);
    expect(res.body).toEqual({
      error: "You already have a check-in for that date",
    });
  });

  it("allows different users to check in on the same date", async () => {
    await create(newUserId());

    const res = await asUser(newUserId()).post("/api/check-ins").send(checkIn);

    expect(res.status).toBe(201);
  });
});

describe("PATCH /api/check-ins/:id", () => {
  it("updates only the fields sent", async () => {
    const userId = newUserId();
    const created = await create(userId);

    const res = await asUser(userId)
      .patch(`/api/check-ins/${created.id}`)
      .send({ mood: 5 });

    expect(res.status).toBe(200);
    expect(checkInSchema.parse(res.body)).toMatchObject({
      ...checkIn,
      id: created.id,
      mood: 5,
    });
  });

  it("returns 409 when moved onto a date that already has a check-in", async () => {
    const userId = newUserId();
    await create(userId, { ...checkIn, date: "2026-03-01" });
    const second = await create(userId, { ...checkIn, date: "2026-03-02" });

    const res = await asUser(userId)
      .patch(`/api/check-ins/${second.id}`)
      .send({ date: "2026-03-01" });

    expect(res.status).toBe(409);
  });

  it("returns 400 for an ID that isn't a UUID", async () => {
    const res = await asUser(newUserId())
      .patch("/api/check-ins/not-a-uuid")
      .send({ mood: 2 });

    expect(res.status).toBe(400);
  });

  it("returns 404 for another user's check-in and leaves it unchanged", async () => {
    const owner = newUserId();
    const created = await create(owner);

    const res = await asUser(newUserId())
      .patch(`/api/check-ins/${created.id}`)
      .send({ mood: 1 });

    expect(res.status).toBe(404);
    expect((await asUser(owner).get("/api/check-ins")).body).toEqual([created]);
  });

  it("returns 404 for an unknown ID", async () => {
    const res = await asUser(newUserId())
      .patch(`/api/check-ins/${randomUUID()}`)
      .send({ mood: 2 });

    expect(res.status).toBe(404);
  });
});

describe("DELETE /api/check-ins/:id", () => {
  it("doesn't exist: check-ins can't be deleted", async () => {
    const userId = newUserId();
    const created = await create(userId);

    const res = await asUser(userId).delete(`/api/check-ins/${created.id}`);

    expect(res.status).toBe(404);
    expect((await asUser(userId).get("/api/check-ins")).body).toEqual([
      created,
    ]);
  });
});

describe("GET /api/check-ins with a date range", () => {
  it("returns only entries in the range, both ends included", async () => {
    const userId = newUserId();
    for (const date of [
      "2026-02-28",
      "2026-03-01",
      "2026-03-31",
      "2026-04-01",
    ]) {
      await create(userId, { ...checkIn, date });
    }

    const res = await asUser(userId).get(
      "/api/check-ins?startDate=2026-03-01&endDate=2026-03-31",
    );

    expect(res.status).toBe(200);
    expect(checkInListSchema.parse(res.body).map((e) => e.date)).toEqual([
      "2026-03-31",
      "2026-03-01",
    ]);
  });

  it.each([
    ["a date that isn't YYYY-MM-DD", "startDate=03/01/26"],
    [
      "an end date before the start date",
      "startDate=2026-03-31&endDate=2026-03-01",
    ],
    ["an unknown parameter", "from=2026-03-01"],
  ])("returns 400 for %s", async (_case, query) => {
    const res = await asUser(newUserId()).get(`/api/check-ins?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: "Invalid query" });
  });
});

describe("GET /api/check-ins pages", () => {
  it("returns `limit` entries after skipping `offset`, newest first", async () => {
    const userId = newUserId();
    for (const day of ["01", "02", "03"]) {
      await create(userId, { ...checkIn, date: `2026-03-${day}` });
    }

    const first = await asUser(userId).get("/api/check-ins?limit=2");
    const rest = await asUser(userId).get("/api/check-ins?limit=2&offset=2");

    expect(checkInListSchema.parse(first.body).map((e) => e.date)).toEqual([
      "2026-03-03",
      "2026-03-02",
    ]);
    expect(checkInListSchema.parse(rest.body).map((e) => e.date)).toEqual([
      "2026-03-01",
    ]);
  });

  it.each([
    ["a limit over 200", "limit=201"],
    ["a negative offset", "offset=-1"],
  ])("returns 400 for %s", async (_case, query) => {
    const res = await asUser(newUserId()).get(`/api/check-ins?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: "Invalid query" });
  });
});
