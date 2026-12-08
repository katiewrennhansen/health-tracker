import { waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useSummary } from "@/queries/useSummary";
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

describe("useSummary", () => {
  it("asks for the summary for the user's own today", async () => {
    api.mockResolvedValue({ workouts: 3 });
    const { result } = renderQueryHook(() => useSummary());

    await waitFor(() => {
      expect(result.current.data).toEqual({ workouts: 3 });
    });
    expect(api).toHaveBeenCalledWith(`/summary?date=${today()}`, {
      schema: expect.anything() as unknown,
    });
  });

  it("asks for nothing until a user is signed in", () => {
    auth.userId = null;
    renderQueryHook(() => useSummary());

    expect(api).not.toHaveBeenCalled();
  });
});
