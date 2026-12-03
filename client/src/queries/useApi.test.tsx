import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { useApi } from "@/queries/useApi";

const auth = vi.hoisted(() => ({ getToken: vi.fn() }));
vi.mock("@clerk/react", () => ({ useAuth: () => auth }));

const fetchMock = vi.fn();

/** Makes the next fetch answer with `status` and, if given, a JSON body. */
const respond = (status: number, body?: unknown) =>
  fetchMock.mockResolvedValueOnce(
    new Response(body === undefined ? null : JSON.stringify(body), {
      status,
    }),
  );

/** The `api` function the hook returns. */
const api = () => renderHook(() => useApi()).result.current;

/** The URL and options of the last fetch. */
const lastRequest = () => fetchMock.mock.lastCall as [string, RequestInit];

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  auth.getToken.mockResolvedValue("token-123");
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useApi", () => {
  it("GETs from /api with the Clerk token, and parses the response with the schema", async () => {
    respond(200, { name: "Sam" });

    const user = await api()("/users", {
      schema: z.object({ name: z.string() }),
    });

    expect(user).toEqual({ name: "Sam" });
    const [url, options] = lastRequest();
    expect(url).toBe("/api/users");
    expect(options.method).toBe("GET");
    expect(options.headers).toEqual({ Authorization: "Bearer token-123" });
    expect(options.body).toBeUndefined();
  });

  it("sends a body as JSON", async () => {
    respond(201, { id: "w1" });

    await api()("/activities", {
      method: "POST",
      body: { effort: 6 },
      schema: z.object({ id: z.string() }),
    });

    const [, options] = lastRequest();
    expect(options.method).toBe("POST");
    expect(options.headers).toEqual({
      "Content-Type": "application/json",
      Authorization: "Bearer token-123",
    });
    expect(options.body).toBe('{"effort":6}');
  });

  it("sends no Authorization header without a token", async () => {
    auth.getToken.mockResolvedValue(null);
    respond(200, []);

    await api()("/activities", { schema: z.array(z.unknown()) });

    expect(lastRequest()[1].headers).toEqual({});
  });

  it("returns nothing for a response without a schema, e.g. a DELETE's 204", async () => {
    respond(204);

    await expect(
      api()("/activities/w1", { method: "DELETE" }),
    ).resolves.toBeUndefined();
  });

  it("throws on a non-2xx response, naming the request and status", async () => {
    respond(500, { error: "Internal server error" });

    await expect(api()("/advice")).rejects.toThrow(
      "GET /api/advice failed with 500",
    );
  });

  it("throws when the response doesn't match the schema", async () => {
    respond(200, { name: 42 });

    await expect(
      api()("/users", { schema: z.object({ name: z.string() }) }),
    ).rejects.toThrow();
  });
});
