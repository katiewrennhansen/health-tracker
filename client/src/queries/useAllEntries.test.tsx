import { waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAllEntries } from "@/queries/useAllEntries";
import { renderQueryHook } from "@/test/queryHooks";
import { today } from "@/utils/utils";

const { api } = vi.hoisted(() => ({ api: vi.fn() }));
vi.mock("@/queries/useApi", () => ({ useApi: () => api }));
vi.mock("@clerk/react", () => ({ useAuth: () => ({ userId: "user_1" }) }));

const range = { startDate: today(), endDate: today() };

const stamps = {
  createdAt: "2026-11-01T00:00:00Z",
  updatedAt: "2026-11-01T00:00:00Z",
};

/** What each list endpoint returns; tests change one to make it fail or stay loading. */
let responses: Record<string, () => Promise<unknown>>;

beforeEach(() => {
  responses = {
    "/activities": () =>
      Promise.resolve([
        {
          id: "w1",
          date: today(),
          type: "run",
          durationMinutes: 30,
          effort: 5,
          ...stamps,
        },
      ]),
    "/alcohol": () =>
      Promise.resolve([{ id: "d1", date: today(), drinks: 2, ...stamps }]),
    "/illnesses": () => Promise.resolve([]),
    "/injuries": () => Promise.resolve([]),
    "/travel": () => Promise.resolve([]),
    "/check-ins": () =>
      Promise.resolve([
        {
          id: "c1",
          date: today(),
          sleepMinutes: 420,
          mood: 3,
          energy: 3,
          soreness: 2,
          stress: 2,
          ...stamps,
        },
      ]),
  };
  api.mockReset();
  api.mockImplementation((path: string) => {
    const endpoint = Object.keys(responses).find(
      (prefix) => path.startsWith(`${prefix}?`) || path === prefix,
    );
    if (!endpoint) throw new Error(`Unexpected request: ${path}`);
    return responses[endpoint]?.();
  });
});

describe("useAllEntries", () => {
  it("loads every list for the range, and today's check-in", async () => {
    const { result } = renderQueryHook(() => useAllEntries(range));

    await waitFor(() => {
      expect(result.current.isPending).toBe(false);
    });
    expect(result.current.activities.map((a) => a.id)).toEqual(["w1"]);
    expect(result.current.alcohol.map((a) => a.id)).toEqual(["d1"]);
    expect(result.current.illnesses).toEqual([]);
    expect(result.current.todayCheckIn?.id).toBe("c1");
    expect(result.current.failed).toBe(false);
    // Every list is asked for with the range.
    for (const path of ["/activities", "/alcohol", "/travel"]) {
      expect(api).toHaveBeenCalledWith(
        `${path}?startDate=${today()}&endDate=${today()}`,
        expect.anything(),
      );
    }
  });

  it("is pending, with empty lists, until every list has loaded", async () => {
    let finishTravel: (value: unknown) => void = () => undefined;
    responses["/travel"] = () =>
      new Promise((resolve) => {
        finishTravel = resolve;
      });
    const { result } = renderQueryHook(() => useAllEntries(range));

    await waitFor(() => {
      expect(result.current.activities).toHaveLength(1);
    });
    expect(result.current.isPending).toBe(true);
    expect(result.current.travel).toEqual([]);

    finishTravel([]);
    await waitFor(() => {
      expect(result.current.isPending).toBe(false);
    });
  });

  it("has failed when one list can't be loaded, still returning the others", async () => {
    responses["/alcohol"] = () => Promise.reject(new Error("500"));
    const { result } = renderQueryHook(() => useAllEntries(range));

    await waitFor(() => {
      expect(result.current.failed).toBe(true);
    });
    expect(result.current.alcohol).toEqual([]);
    expect(result.current.activities.map((a) => a.id)).toEqual(["w1"]);
  });
});
