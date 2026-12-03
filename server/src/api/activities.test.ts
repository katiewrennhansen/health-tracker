import { randomUUID } from "node:crypto";
import {
  type ActivityInput,
  activityListSchema,
  activitySchema,
} from "@health-tracker/shared";
import { describe, expect, it, vi } from "vitest";
import { createActivity } from "../db/activities.ts";
import { asUser } from "../test/api.ts";
import { newUserId } from "../test/new-user-id.ts";

vi.mock("@clerk/express", () => import("../test/clerk-mock.ts"));

const run: ActivityInput = {
  date: "2026-03-10",
  type: "run",
  durationMinutes: 45,
  effort: 6,
};

/** Creates an activity through the API and returns it. */
const create = async (userId: string, input: ActivityInput = run) => {
  const res = await asUser(userId).post("/api/activities").send(input);
  return activitySchema.parse(res.body);
};

describe("GET /api/activities", () => {
  it("returns only the signed-in user's activities, newest first", async () => {
    const userId = newUserId();
    await create(userId, { ...run, date: "2026-03-01" });
    await create(userId, { ...run, date: "2026-03-05" });
    await create(newUserId(), { ...run, date: "2026-03-03" });

    const res = await asUser(userId).get("/api/activities");

    expect(res.status).toBe(200);
    expect(activityListSchema.parse(res.body).map((a) => a.date)).toEqual([
      "2026-03-05",
      "2026-03-01",
    ]);
  });
});

describe("GET /api/activities with a date range", () => {
  it("returns only activities from startDate to endDate, inclusive", async () => {
    const userId = newUserId();
    for (const date of [
      "2026-03-01",
      "2026-03-05",
      "2026-03-09",
      "2026-03-12",
    ]) {
      await create(userId, { ...run, date });
    }

    const res = await asUser(userId).get(
      "/api/activities?startDate=2026-03-05&endDate=2026-03-09",
    );

    expect(res.status).toBe(200);
    expect(activityListSchema.parse(res.body).map((a) => a.date)).toEqual([
      "2026-03-09",
      "2026-03-05",
    ]);
  });

  it("accepts just one end of the range", async () => {
    const userId = newUserId();
    for (const date of ["2026-03-01", "2026-03-05", "2026-03-09"]) {
      await create(userId, { ...run, date });
    }

    const from = await asUser(userId).get(
      "/api/activities?startDate=2026-03-05",
    );
    const until = await asUser(userId).get(
      "/api/activities?endDate=2026-03-05",
    );

    expect(activityListSchema.parse(from.body).map((a) => a.date)).toEqual([
      "2026-03-09",
      "2026-03-05",
    ]);
    expect(activityListSchema.parse(until.body).map((a) => a.date)).toEqual([
      "2026-03-05",
      "2026-03-01",
    ]);
  });

  it("still only returns the signed-in user's activities", async () => {
    await create(newUserId(), { ...run, date: "2026-03-05" });

    const res = await asUser(newUserId()).get(
      "/api/activities?startDate=2026-03-01&endDate=2026-03-31",
    );

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it.each([
    ["a date that isn't YYYY-MM-DD", "startDate=10/10/26", ["startDate"]],
    [
      "an end date before the start date",
      "startDate=2026-03-09&endDate=2026-03-01",
      ["endDate"],
    ],
    ["an unknown parameter", "start=2026-03-01", []],
  ])("returns 400 for %s", async (_case, query, path) => {
    const res = await asUser(newUserId()).get(`/api/activities?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      error: "Invalid query",
      issues: [expect.objectContaining({ path })],
    });
  });
});

describe("GET /api/activities pages", () => {
  /** Saves one activity on each of `days` March days (Mar 1, 2, ...), straight to the database. */
  const createDays = async (userId: string, days: number) => {
    for (let day = 1; day <= days; day++) {
      await createActivity(userId, {
        ...run,
        date: `2026-03-${String(day).padStart(2, "0")}`,
      });
    }
  };
  const datesOf = (body: unknown) =>
    activityListSchema.parse(body).map((a) => a.date);

  it("returns `limit` activities after skipping `offset`, newest first", async () => {
    const userId = newUserId();
    await createDays(userId, 5);

    const first = await asUser(userId).get("/api/activities?limit=2");
    const second = await asUser(userId).get("/api/activities?limit=2&offset=2");
    const last = await asUser(userId).get("/api/activities?limit=2&offset=4");

    expect(datesOf(first.body)).toEqual(["2026-03-05", "2026-03-04"]);
    expect(datesOf(second.body)).toEqual(["2026-03-03", "2026-03-02"]);
    expect(datesOf(last.body)).toEqual(["2026-03-01"]);
  });

  it("pages within a date range", async () => {
    const userId = newUserId();
    await createDays(userId, 5);

    const res = await asUser(userId).get(
      "/api/activities?startDate=2026-03-02&endDate=2026-03-04&limit=2&offset=1",
    );

    expect(datesOf(res.body)).toEqual(["2026-03-03", "2026-03-02"]);
  });

  it("returns at most 200 when no limit is sent", async () => {
    const userId = newUserId();
    await Promise.all(
      Array.from({ length: 201 }, () => createActivity(userId, run)),
    );

    const res = await asUser(userId).get("/api/activities");

    expect(activityListSchema.parse(res.body)).toHaveLength(200);
  });

  it.each([
    ["a limit of 0", "limit=0", ["limit"]],
    ["a limit over 200", "limit=201", ["limit"]],
    ["a limit that isn't a number", "limit=abc", ["limit"]],
    ["a negative offset", "offset=-1", ["offset"]],
  ])("returns 400 for %s", async (_case, query, path) => {
    const res = await asUser(newUserId()).get(`/api/activities?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      error: "Invalid query",
      issues: [expect.objectContaining({ path })],
    });
  });
});

describe("POST /api/activities", () => {
  it("saves the activity and returns 201 without the user ID", async () => {
    const res = await asUser(newUserId()).post("/api/activities").send(run);

    expect(res.status).toBe(201);
    expect(activitySchema.parse(res.body)).toMatchObject(run);
    expect(res.body).not.toHaveProperty("userId");
  });

  it("returns 400 with field issues for an invalid body", async () => {
    const res = await asUser(newUserId())
      .post("/api/activities")
      .send({ ...run, effort: 11 });

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      error: "Invalid activity",
      issues: [expect.objectContaining({ path: ["effort"] })],
    });
  });

  it("rejects a user ID sent in the body", async () => {
    const userId = newUserId();
    const other = newUserId();

    const res = await asUser(userId)
      .post("/api/activities")
      .send({ ...run, userId: other });

    // The schema is strict, so the extra field is rejected rather than used.
    expect(res.status).toBe(400);
    const otherList = await asUser(other).get("/api/activities");
    expect(otherList.body).toEqual([]);
  });
});

describe("PATCH /api/activities/:id", () => {
  it("updates only the fields sent", async () => {
    const userId = newUserId();
    const created = await create(userId);

    const res = await asUser(userId)
      .patch(`/api/activities/${created.id}`)
      .send({ effort: 9 });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ...created, effort: 9 });
  });

  it("returns 400 for an empty patch", async () => {
    const userId = newUserId();
    const created = await create(userId);

    const res = await asUser(userId)
      .patch(`/api/activities/${created.id}`)
      .send({});

    expect(res.status).toBe(400);
  });

  it("returns 400 for an ID that isn't a UUID", async () => {
    const res = await asUser(newUserId())
      .patch("/api/activities/not-a-uuid")
      .send({ effort: 2 });

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: "Invalid ID" });
  });

  it("returns 404 for another user's activity and leaves it unchanged", async () => {
    const owner = newUserId();
    const created = await create(owner);

    const res = await asUser(newUserId())
      .patch(`/api/activities/${created.id}`)
      .send({ effort: 1 });

    expect(res.status).toBe(404);
    expect((await asUser(owner).get("/api/activities")).body).toEqual([
      created,
    ]);
  });

  it("returns 404 for an unknown ID", async () => {
    const res = await asUser(newUserId())
      .patch(`/api/activities/${randomUUID()}`)
      .send({ effort: 2 });

    expect(res.status).toBe(404);
  });
});

describe("DELETE /api/activities/:id", () => {
  it("deletes the activity, then returns 404 for it", async () => {
    const userId = newUserId();
    const created = await create(userId);

    const first = await asUser(userId).delete(`/api/activities/${created.id}`);
    const second = await asUser(userId).delete(`/api/activities/${created.id}`);

    expect(first.status).toBe(204);
    expect(second.status).toBe(404);
    expect((await asUser(userId).get("/api/activities")).body).toEqual([]);
  });

  it("returns 404 for another user's activity and keeps it", async () => {
    const owner = newUserId();
    const created = await create(owner);

    const res = await asUser(newUserId()).delete(
      `/api/activities/${created.id}`,
    );

    expect(res.status).toBe(404);
    expect((await asUser(owner).get("/api/activities")).body).toEqual([
      created,
    ]);
  });

  it("returns 400 for an ID that isn't a UUID", async () => {
    const res = await asUser(newUserId()).delete("/api/activities/123");

    expect(res.status).toBe(400);
  });
});
