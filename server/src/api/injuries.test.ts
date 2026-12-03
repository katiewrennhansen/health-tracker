import { randomUUID } from "node:crypto";
import {
  type InjuryInput,
  injuryListSchema,
  injurySchema,
} from "@health-tracker/shared";
import { describe, expect, it, vi } from "vitest";
import { asUser } from "../test/api.ts";
import { newUserId } from "../test/new-user-id.ts";

vi.mock("@clerk/express", () => import("../test/clerk-mock.ts"));

const knee: InjuryInput = {
  startDate: "2026-03-01",
  endDate: null,
  bodyArea: "knee",
  severity: 4,
};

/** Creates an injury through the API and returns it. */
const create = async (userId: string, input: InjuryInput = knee) => {
  const res = await asUser(userId).post("/api/injuries").send(input);
  return injurySchema.parse(res.body);
};

describe("GET /api/injuries", () => {
  it("returns only the signed-in user's injuries", async () => {
    const userId = newUserId();
    const mine = await create(userId);
    await create(newUserId());

    const res = await asUser(userId).get("/api/injuries");

    expect(res.status).toBe(200);
    expect(injuryListSchema.parse(res.body)).toEqual([mine]);
  });
});

describe("POST /api/injuries", () => {
  it("saves the injury and returns 201", async () => {
    const res = await asUser(newUserId()).post("/api/injuries").send(knee);

    expect(res.status).toBe(201);
    expect(injurySchema.parse(res.body)).toMatchObject(knee);
  });

  it("returns 400 with field issues for an invalid body", async () => {
    const res = await asUser(newUserId())
      .post("/api/injuries")
      .send({ ...knee, bodyArea: "tail" });

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      error: "Invalid injury",
      issues: [expect.objectContaining({ path: ["bodyArea"] })],
    });
  });
});

describe("PATCH /api/injuries/:id", () => {
  it("marks the injury healed with an end date", async () => {
    const userId = newUserId();
    const created = await create(userId);

    const res = await asUser(userId)
      .patch(`/api/injuries/${created.id}`)
      .send({ endDate: "2026-03-20" });

    expect(res.status).toBe(200);
    expect(injurySchema.parse(res.body)).toMatchObject({
      ...knee,
      id: created.id,
      endDate: "2026-03-20",
    });
  });

  it("returns 400 for an end date before the stored start date", async () => {
    const userId = newUserId();
    const created = await create(userId);

    const res = await asUser(userId)
      .patch(`/api/injuries/${created.id}`)
      .send({ endDate: "2026-02-20" });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: "End date can't be before the start date",
    });
  });

  it("returns 400 for an ID that isn't a UUID", async () => {
    const res = await asUser(newUserId())
      .patch("/api/injuries/not-a-uuid")
      .send({ severity: 2 });

    expect(res.status).toBe(400);
  });

  it("returns 404 for another user's injury and leaves it unchanged", async () => {
    const owner = newUserId();
    const created = await create(owner);

    const res = await asUser(newUserId())
      .patch(`/api/injuries/${created.id}`)
      .send({ severity: 1 });

    expect(res.status).toBe(404);
    expect((await asUser(owner).get("/api/injuries")).body).toEqual([created]);
  });

  it("returns 404 for an unknown ID", async () => {
    const res = await asUser(newUserId())
      .patch(`/api/injuries/${randomUUID()}`)
      .send({ severity: 2 });

    expect(res.status).toBe(404);
  });
});

describe("DELETE /api/injuries/:id", () => {
  it("deletes the injury, then returns 404 for it", async () => {
    const userId = newUserId();
    const created = await create(userId);

    const first = await asUser(userId).delete(`/api/injuries/${created.id}`);
    const second = await asUser(userId).delete(`/api/injuries/${created.id}`);

    expect(first.status).toBe(204);
    expect(second.status).toBe(404);
  });

  it("returns 404 for another user's injury and keeps it", async () => {
    const owner = newUserId();
    const created = await create(owner);

    const res = await asUser(newUserId()).delete(`/api/injuries/${created.id}`);

    expect(res.status).toBe(404);
    expect((await asUser(owner).get("/api/injuries")).body).toEqual([created]);
  });
});

describe("GET /api/injuries with a date range", () => {
  it("returns only entries that overlap the range", async () => {
    const userId = newUserId();
    await create(userId, {
      ...knee,
      startDate: "2026-02-01",
      endDate: "2026-02-05",
    });
    await create(userId, { ...knee, startDate: "2026-02-25", endDate: null });
    await create(userId, { ...knee, startDate: "2026-04-02", endDate: null });

    const res = await asUser(userId).get(
      "/api/injuries?startDate=2026-03-01&endDate=2026-03-31",
    );

    expect(res.status).toBe(200);
    expect(injuryListSchema.parse(res.body).map((e) => e.startDate)).toEqual([
      "2026-02-25",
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
    const res = await asUser(newUserId()).get(`/api/injuries?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: "Invalid query" });
  });
});

describe("GET /api/injuries pages", () => {
  it("returns `limit` entries after skipping `offset`, newest first", async () => {
    const userId = newUserId();
    for (const day of ["01", "02", "03"]) {
      await create(userId, { ...knee, startDate: `2026-03-${day}` });
    }

    const first = await asUser(userId).get("/api/injuries?limit=2");
    const rest = await asUser(userId).get("/api/injuries?limit=2&offset=2");

    expect(injuryListSchema.parse(first.body).map((e) => e.startDate)).toEqual([
      "2026-03-03",
      "2026-03-02",
    ]);
    expect(injuryListSchema.parse(rest.body).map((e) => e.startDate)).toEqual([
      "2026-03-01",
    ]);
  });

  it.each([
    ["a limit over 200", "limit=201"],
    ["a negative offset", "offset=-1"],
  ])("returns 400 for %s", async (_case, query) => {
    const res = await asUser(newUserId()).get(`/api/injuries?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: "Invalid query" });
  });
});
