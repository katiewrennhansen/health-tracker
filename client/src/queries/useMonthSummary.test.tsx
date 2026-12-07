import { waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useMonthSummary } from "@/queries/useMonthSummary";
import { renderQueryHook } from "@/test/queryHooks";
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

describe("useMonthSummary", () => {
  it("asks for the month summary for the user's own today", async () => {
    api.mockResolvedValue({ workouts: 3 });
    const { result } = renderQueryHook(() => useMonthSummary());

    await waitFor(() => {
      expect(result.current.data).toEqual({ workouts: 3 });
    });
    expect(api).toHaveBeenCalledWith(`/summary/month?date=${today()}`, {
      schema: expect.anything() as unknown,
    });
  });

  it("asks for nothing until a user is signed in", () => {
    auth.userId = null;
    renderQueryHook(() => useMonthSummary());

    expect(api).not.toHaveBeenCalled();
  });
});
