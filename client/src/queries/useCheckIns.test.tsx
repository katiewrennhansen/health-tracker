import { waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useCheckIns } from "@/queries/useCheckIns";
import { describeListQuery, renderQueryHook } from "@/test/queryHooks";
import { today } from "@/utils/utils";

const { api, auth } = vi.hoisted(() => {
  // Signed in as user_1; tests set `userId` to null for signed out.
  const auth: { userId: string | null } = { userId: "user_1" };
  return { api: vi.fn(), auth };
});
vi.mock("@/queries/useApi", () => ({ useApi: () => api }));
vi.mock("@clerk/react", () => ({ useAuth: () => auth }));

beforeEach(() => {
  api.mockReset();
  auth.userId = "user_1";
});

describeListQuery("useCheckIns", useCheckIns, "/check-ins", { api, auth });

describe("useCheckIns todayCheckIn", () => {
  it("is today's check-in when the list has one", async () => {
    api.mockResolvedValue([
      { id: "c2", date: today() },
      { id: "c1", date: "2026-01-01" },
    ]);
    const { result } = renderQueryHook(() => useCheckIns());

    await waitFor(() => {
      expect(result.current.todayCheckIn).toEqual({ id: "c2", date: today() });
    });
  });

  it("is undefined when there's no check-in for today", async () => {
    api.mockResolvedValue([{ id: "c1", date: "2026-01-01" }]);
    const { result } = renderQueryHook(() => useCheckIns());

    await waitFor(() => {
      expect(result.current.data).toHaveLength(1);
    });
    expect(result.current.todayCheckIn).toBeUndefined();
  });
});
