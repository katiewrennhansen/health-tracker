import { act, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAdvice } from "@/queries/useAdvice";
import { useAlcoholMutations } from "@/queries/useAlcoholMutations";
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

describe("useAdvice", () => {
  it("asks for the advice for the user's own today", async () => {
    api.mockResolvedValue({ readiness: "go" });
    const { result } = renderQueryHook(() => useAdvice());

    await waitFor(() => {
      expect(result.current.data).toEqual({ readiness: "go" });
    });
    expect(api).toHaveBeenCalledWith(`/advice?date=${today()}`, {
      schema: expect.anything() as unknown,
    });
  });

  it("refetches the new advice after something is logged", async () => {
    let readiness = "go";
    api.mockImplementation((path: string) =>
      Promise.resolve(path.startsWith("/advice") ? { readiness } : {}),
    );
    const { result } = renderQueryHook(() => ({
      advice: useAdvice(),
      alcohol: useAlcoholMutations(),
    }));
    await waitFor(() => {
      expect(result.current.advice.data).toEqual({ readiness: "go" });
    });

    // The server's advice changes once the drinks are logged.
    readiness = "moderate";
    await act(() =>
      result.current.alcohol.createAlcohol.mutateAsync({
        date: today(),
        drinks: 5,
      }),
    );

    await waitFor(() => {
      expect(result.current.advice.data).toEqual({ readiness: "moderate" });
    });
  });

  it("asks for nothing until a user is signed in", () => {
    auth.userId = null;
    renderQueryHook(() => useAdvice());

    expect(api).not.toHaveBeenCalled();
  });
});
