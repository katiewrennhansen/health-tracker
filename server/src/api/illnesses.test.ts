import { randomUUID } from "node:crypto";
import {
  type IllnessInput,
  illnessListSchema,
  illnessSchema,
} from "@health-tracker/shared";
import { describe, expect, it, vi } from "vitest";
import { asUser } from "../test/api.ts";
import { newUserId } from "../test/new-user-id.ts";

vi.mock("@clerk/express", () => import("../test/clerk-mock.ts"));

const cold: IllnessInput = {
  startDate: "2026-03-01",
  endDate: null,
  severity: "mild",
  symptoms: ["cough", "sore_throat"],
};

/** Creates an illness through the API and returns it. */
const create = async (userId: string, input: IllnessInput = cold) => {
  const res = await asUser(userId).post("/api/illnesses").send(input);
  return illnessSchema.parse(res.body);
};

describe("GET /api/illnesses", () => {
  it("returns only the signed-in user's illnesses", async () => {
    const userId = newUserId();
    const mine = await create(userId);
    await create(newUserId());

    const res = await asUser(userId).get("/api/illnesses");

    expect(res.status).toBe(200);
    expect(illnessListSchema.parse(res.body)).toEqual([mine]);
  });
});

describe("POST /api/illnesses", () => {
  it("saves the illness and returns 201", async () => {
    const res = await asUser(newUserId()).post("/api/illnesses").send(cold);

    expect(res.status).toBe(201);
    expect(illnessSchema.parse(res.body)).toMatchObject(cold);
  });

  it("returns 400 for an end date before the start date", async () => {
    const res = await asUser(newUserId())
      .post("/api/illnesses")
      .send({ ...cold, endDate: "2026-02-20" });

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      error: "Invalid illness",
      issues: [expect.objectContaining({ path: ["endDate"] })],
    });
  });

  it("returns 400 for an unknown symptom", async () => {
    const res = await asUser(newUserId())
      .post("/api/illnesses")
      .send({ ...cold, symptoms: ["sneezing_fit"] });

    expect(res.status).toBe(400);
  });
});

describe("PATCH /api/illnesses/:id", () => {
  it("marks the illness over with an end date", async () => {
    const userId = newUserId();
    const created = await create(userId);

    const res = await asUser(userId)
      .patch(`/api/illnesses/${created.id}`)
      .send({ endDate: "2026-03-06" });

    expect(res.status).toBe(200);
    expect(illnessSchema.parse(res.body)).toMatchObject({
      ...cold,
      id: created.id,
      endDate: "2026-03-06",
    });
  });

  it("returns 400 for an end date before the stored start date", async () => {
    const userId = newUserId();
    const created = await create(userId);

    const res = await asUser(userId)
      .patch(`/api/illnesses/${created.id}`)
      .send({ endDate: "2026-02-20" });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: "End date can't be before the start date",
    });
  });

  it("returns 400 for an ID that isn't a UUID", async () => {
    const res = await asUser(newUserId())
      .patch("/api/illnesses/not-a-uuid")
      .send({ severity: "severe" });

    expect(res.status).toBe(400);
  });

  it("returns 404 for another user's illness and leaves it unchanged", async () => {
    const owner = newUserId();
    const created = await create(owner);

    const res = await asUser(newUserId())
      .patch(`/api/illnesses/${created.id}`)
      .send({ severity: "severe" });

    expect(res.status).toBe(404);
    expect((await asUser(owner).get("/api/illnesses")).body).toEqual([created]);
  });

  it("returns 404 for an unknown ID", async () => {
    const res = await asUser(newUserId())
      .patch(`/api/illnesses/${randomUUID()}`)
      .send({ severity: "severe" });

    expect(res.status).toBe(404);
  });
});

describe("DELETE /api/illnesses/:id", () => {
  it("deletes the illness, then returns 404 for it", async () => {
    const userId = newUserId();
    const created = await create(userId);

    const first = await asUser(userId).delete(`/api/illnesses/${created.id}`);
    const second = await asUser(userId).delete(`/api/illnesses/${created.id}`);

    expect(first.status).toBe(204);
    expect(second.status).toBe(404);
  });

  it("returns 404 for another user's illness and keeps it", async () => {
    const owner = newUserId();
    const created = await create(owner);

    const res = await asUser(newUserId()).delete(
      `/api/illnesses/${created.id}`,
    );

    expect(res.status).toBe(404);
    expect((await asUser(owner).get("/api/illnesses")).body).toEqual([created]);
  });
});

describe("GET /api/illnesses with a date range", () => {
  it("returns only entries that overlap the range", async () => {
    const userId = newUserId();
    await create(userId, {
      ...cold,
      startDate: "2026-02-01",
      endDate: "2026-02-05",
    });
    await create(userId, {
      ...cold,
      startDate: "2026-02-25",
      endDate: "2026-03-03",
    });
    await create(userId, { ...cold, startDate: "2026-03-20", endDate: null });
    await create(userId, { ...cold, startDate: "2026-04-02", endDate: null });

    const res = await asUser(userId).get(
      "/api/illnesses?startDate=2026-03-01&endDate=2026-03-31",
    );

    expect(res.status).toBe(200);
    expect(illnessListSchema.parse(res.body).map((e) => e.startDate)).toEqual([
      "2026-03-20",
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
    const res = await asUser(newUserId()).get(`/api/illnesses?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: "Invalid query" });
  });
});

describe("GET /api/illnesses pages", () => {
  it("returns `limit` entries after skipping `offset`, newest first", async () => {
    const userId = newUserId();
    for (const day of ["01", "02", "03"]) {
      await create(userId, { ...cold, startDate: `2026-03-${day}` });
    }

    const first = await asUser(userId).get("/api/illnesses?limit=2");
    const rest = await asUser(userId).get("/api/illnesses?limit=2&offset=2");

    expect(illnessListSchema.parse(first.body).map((e) => e.startDate)).toEqual(
      ["2026-03-03", "2026-03-02"],
    );
    expect(illnessListSchema.parse(rest.body).map((e) => e.startDate)).toEqual([
      "2026-03-01",
    ]);
  });

  it.each([
    ["a limit over 200", "limit=201"],
    ["a negative offset", "offset=-1"],
  ])("returns 400 for %s", async (_case, query) => {
    const res = await asUser(newUserId()).get(`/api/illnesses?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: "Invalid query" });
  });
});
