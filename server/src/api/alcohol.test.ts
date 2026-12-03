import { randomUUID } from "node:crypto";
import {
  type AlcoholInput,
  alcoholListSchema,
  alcoholSchema,
} from "@health-tracker/shared";
import { describe, expect, it, vi } from "vitest";
import { asUser } from "../test/api.ts";
import { newUserId } from "../test/new-user-id.ts";

vi.mock("@clerk/express", () => import("../test/clerk-mock.ts"));

const twoDrinks: AlcoholInput = { date: "2026-03-10", drinks: 2 };

/** Creates an alcohol entry through the API and returns it. */
const create = async (userId: string, input: AlcoholInput = twoDrinks) => {
  const res = await asUser(userId).post("/api/alcohol").send(input);
  return alcoholSchema.parse(res.body);
};

describe("GET /api/alcohol", () => {
  it("returns only the signed-in user's entries, newest first", async () => {
    const userId = newUserId();
    await create(userId, { ...twoDrinks, date: "2026-03-01" });
    await create(userId, { ...twoDrinks, date: "2026-03-05" });
    await create(newUserId(), { ...twoDrinks, date: "2026-03-03" });

    const res = await asUser(userId).get("/api/alcohol");

    expect(res.status).toBe(200);
    expect(alcoholListSchema.parse(res.body).map((a) => a.date)).toEqual([
      "2026-03-05",
      "2026-03-01",
    ]);
  });
});

describe("POST /api/alcohol", () => {
  it("saves the entry and returns 201", async () => {
    const res = await asUser(newUserId()).post("/api/alcohol").send(twoDrinks);

    expect(res.status).toBe(201);
    expect(alcoholSchema.parse(res.body)).toMatchObject(twoDrinks);
  });

  it("returns 400 with field issues for an invalid body", async () => {
    const res = await asUser(newUserId())
      .post("/api/alcohol")
      .send({ ...twoDrinks, drinks: 0 });

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      error: "Invalid alcohol entry",
      issues: [expect.objectContaining({ path: ["drinks"] })],
    });
  });
});

describe("PATCH /api/alcohol/:id", () => {
  it("updates only the fields sent", async () => {
    const userId = newUserId();
    const created = await create(userId);

    const res = await asUser(userId)
      .patch(`/api/alcohol/${created.id}`)
      .send({ drinks: 4 });

    expect(res.status).toBe(200);
    expect(alcoholSchema.parse(res.body)).toMatchObject({
      id: created.id,
      date: created.date,
      drinks: 4,
    });
  });

  it("returns 400 for an ID that isn't a UUID", async () => {
    const res = await asUser(newUserId())
      .patch("/api/alcohol/not-a-uuid")
      .send({ drinks: 1 });

    expect(res.status).toBe(400);
  });

  it("returns 404 for another user's entry and leaves it unchanged", async () => {
    const owner = newUserId();
    const created = await create(owner);

    const res = await asUser(newUserId())
      .patch(`/api/alcohol/${created.id}`)
      .send({ drinks: 9 });

    expect(res.status).toBe(404);
    expect((await asUser(owner).get("/api/alcohol")).body).toEqual([created]);
  });

  it("returns 404 for an unknown ID", async () => {
    const res = await asUser(newUserId())
      .patch(`/api/alcohol/${randomUUID()}`)
      .send({ drinks: 1 });

    expect(res.status).toBe(404);
  });
});

describe("DELETE /api/alcohol/:id", () => {
  it("deletes the entry, then returns 404 for it", async () => {
    const userId = newUserId();
    const created = await create(userId);

    const first = await asUser(userId).delete(`/api/alcohol/${created.id}`);
    const second = await asUser(userId).delete(`/api/alcohol/${created.id}`);

    expect(first.status).toBe(204);
    expect(second.status).toBe(404);
  });

  it("returns 404 for another user's entry and keeps it", async () => {
    const owner = newUserId();
    const created = await create(owner);

    const res = await asUser(newUserId()).delete(`/api/alcohol/${created.id}`);

    expect(res.status).toBe(404);
    expect((await asUser(owner).get("/api/alcohol")).body).toEqual([created]);
  });
});

describe("GET /api/alcohol with a date range", () => {
  it("returns only entries in the range, both ends included", async () => {
    const userId = newUserId();
    for (const date of [
      "2026-02-28",
      "2026-03-01",
      "2026-03-31",
      "2026-04-01",
    ]) {
      await create(userId, { ...twoDrinks, date });
    }

    const res = await asUser(userId).get(
      "/api/alcohol?startDate=2026-03-01&endDate=2026-03-31",
    );

    expect(res.status).toBe(200);
    expect(alcoholListSchema.parse(res.body).map((e) => e.date)).toEqual([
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
    const res = await asUser(newUserId()).get(`/api/alcohol?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: "Invalid query" });
  });
});

describe("GET /api/alcohol pages", () => {
  it("returns `limit` entries after skipping `offset`, newest first", async () => {
    const userId = newUserId();
    for (const day of ["01", "02", "03"]) {
      await create(userId, { ...twoDrinks, date: `2026-03-${day}` });
    }

    const first = await asUser(userId).get("/api/alcohol?limit=2");
    const rest = await asUser(userId).get("/api/alcohol?limit=2&offset=2");

    expect(alcoholListSchema.parse(first.body).map((e) => e.date)).toEqual([
      "2026-03-03",
      "2026-03-02",
    ]);
    expect(alcoholListSchema.parse(rest.body).map((e) => e.date)).toEqual([
      "2026-03-01",
    ]);
  });

  it.each([
    ["a limit over 200", "limit=201"],
    ["a negative offset", "offset=-1"],
  ])("returns 400 for %s", async (_case, query) => {
    const res = await asUser(newUserId()).get(`/api/alcohol?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: "Invalid query" });
  });
});
