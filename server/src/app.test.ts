import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { app, asUser } from "./test/api.ts";
import { newUserId } from "./test/new-user-id.ts";

vi.mock("@clerk/express", () => import("./test/clerk-mock.ts"));

describe("app", () => {
  it("answers /health without a session", async () => {
    const res = await request(app).get("/health");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok", database: "ok" });
  });

  it.each([
    "/api/activities",
    "/api/advice",
    "/api/alcohol",
    "/api/check-ins",
    "/api/illnesses",
    "/api/injuries",
    "/api/travel",
    "/api/users",
  ])("rejects %s without a session", async (path) => {
    const res = await request(app).get(path);

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "Sign in required" });
  });

  it("returns a JSON 404 for unknown routes", async () => {
    const res = await asUser(newUserId()).get("/api/nope");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Not found: GET /api/nope" });
  });

  it("returns 400 for a malformed JSON body", async () => {
    const res = await asUser(newUserId())
      .post("/api/activities")
      .set("Content-Type", "application/json")
      .send("{not json");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error");
  });

  it("sends rate limit headers on API responses", async () => {
    const res = await asUser(newUserId()).get("/api/activities");

    expect(res.headers).toHaveProperty("ratelimit-policy");
    expect(res.headers).toHaveProperty("ratelimit");
  });
});
