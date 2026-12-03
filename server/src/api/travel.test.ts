import { randomUUID } from "node:crypto";
import {
  type TravelInput,
  travelListSchema,
  travelSchema,
} from "@health-tracker/shared";
import { describe, expect, it, vi } from "vitest";
import { asUser } from "../test/api.ts";
import { newUserId } from "../test/new-user-id.ts";

vi.mock("@clerk/express", () => import("../test/clerk-mock.ts"));

const trip: TravelInput = {
  startDate: "2026-03-01",
  endDate: "2026-03-08",
  destination: "Denver",
  altitudeM: 1609,
  timeZoneShift: -2,
  notes: null,
};

/** Creates a trip through the API and returns it. */
const create = async (userId: string, input: TravelInput = trip) => {
  const res = await asUser(userId).post("/api/travel").send(input);
  return travelSchema.parse(res.body);
};

describe("GET /api/travel", () => {
  it("returns only the signed-in user's trips", async () => {
    const userId = newUserId();
    const mine = await create(userId);
    await create(newUserId());

    const res = await asUser(userId).get("/api/travel");

    expect(res.status).toBe(200);
    expect(travelListSchema.parse(res.body)).toEqual([mine]);
  });
});

describe("POST /api/travel", () => {
  it("saves the trip and returns 201", async () => {
    const res = await asUser(newUserId()).post("/api/travel").send(trip);

    expect(res.status).toBe(201);
    expect(travelSchema.parse(res.body)).toMatchObject(trip);
  });

  it("returns 400 for a return date before the leaving date", async () => {
    const res = await asUser(newUserId())
      .post("/api/travel")
      .send({ ...trip, endDate: "2026-02-20" });

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      error: "Invalid trip",
      issues: [expect.objectContaining({ path: ["endDate"] })],
    });
  });
});

describe("PATCH /api/travel/:id", () => {
  it("updates only the fields sent", async () => {
    const userId = newUserId();
    const created = await create(userId);

    const res = await asUser(userId)
      .patch(`/api/travel/${created.id}`)
      .send({ destination: "Boulder" });

    expect(res.status).toBe(200);
    expect(travelSchema.parse(res.body)).toMatchObject({
      ...trip,
      id: created.id,
      destination: "Boulder",
    });
  });

  it("returns 400 for a return date before the stored leaving date", async () => {
    const userId = newUserId();
    const created = await create(userId);

    const res = await asUser(userId)
      .patch(`/api/travel/${created.id}`)
      .send({ endDate: "2026-02-20" });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: "Return date can't be before the leaving date",
    });
  });

  it("returns 400 for an ID that isn't a UUID", async () => {
    const res = await asUser(newUserId())
      .patch("/api/travel/not-a-uuid")
      .send({ destination: "Boulder" });

    expect(res.status).toBe(400);
  });

  it("returns 404 for another user's trip and leaves it unchanged", async () => {
    const owner = newUserId();
    const created = await create(owner);

    const res = await asUser(newUserId())
      .patch(`/api/travel/${created.id}`)
      .send({ destination: "Boulder" });

    expect(res.status).toBe(404);
    expect((await asUser(owner).get("/api/travel")).body).toEqual([created]);
  });

  it("returns 404 for an unknown ID", async () => {
    const res = await asUser(newUserId())
      .patch(`/api/travel/${randomUUID()}`)
      .send({ destination: "Boulder" });

    expect(res.status).toBe(404);
  });
});

describe("DELETE /api/travel/:id", () => {
  it("deletes the trip, then returns 404 for it", async () => {
    const userId = newUserId();
    const created = await create(userId);

    const first = await asUser(userId).delete(`/api/travel/${created.id}`);
    const second = await asUser(userId).delete(`/api/travel/${created.id}`);

    expect(first.status).toBe(204);
    expect(second.status).toBe(404);
  });

  it("returns 404 for another user's trip and keeps it", async () => {
    const owner = newUserId();
    const created = await create(owner);

    const res = await asUser(newUserId()).delete(`/api/travel/${created.id}`);

    expect(res.status).toBe(404);
    expect((await asUser(owner).get("/api/travel")).body).toEqual([created]);
  });
});

describe("GET /api/travel with a date range", () => {
  it("returns only entries that overlap the range", async () => {
    const userId = newUserId();
    await create(userId, {
      ...trip,
      startDate: "2026-02-01",
      endDate: "2026-02-08",
    });
    await create(userId, {
      ...trip,
      startDate: "2026-02-27",
      endDate: "2026-03-04",
    });
    await create(userId, {
      ...trip,
      startDate: "2026-04-01",
      endDate: "2026-04-03",
    });

    const res = await asUser(userId).get(
      "/api/travel?startDate=2026-03-01&endDate=2026-03-31",
    );

    expect(res.status).toBe(200);
    expect(travelListSchema.parse(res.body).map((e) => e.startDate)).toEqual([
      "2026-02-27",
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
    const res = await asUser(newUserId()).get(`/api/travel?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: "Invalid query" });
  });
});

describe("GET /api/travel pages", () => {
  it("returns `limit` entries after skipping `offset`, newest first", async () => {
    const userId = newUserId();
    for (const day of ["01", "02", "03"]) {
      await create(userId, { ...trip, startDate: `2026-03-${day}` });
    }

    const first = await asUser(userId).get("/api/travel?limit=2");
    const rest = await asUser(userId).get("/api/travel?limit=2&offset=2");

    expect(travelListSchema.parse(first.body).map((e) => e.startDate)).toEqual([
      "2026-03-03",
      "2026-03-02",
    ]);
    expect(travelListSchema.parse(rest.body).map((e) => e.startDate)).toEqual([
      "2026-03-01",
    ]);
  });

  it.each([
    ["a limit over 200", "limit=201"],
    ["a negative offset", "offset=-1"],
  ])("returns 400 for %s", async (_case, query) => {
    const res = await asUser(newUserId()).get(`/api/travel?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: "Invalid query" });
  });
});
