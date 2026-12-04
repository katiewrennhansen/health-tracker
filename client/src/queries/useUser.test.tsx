import { waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useUser } from "@/queries/useUser";
import { renderQueryHook } from "@/test/queryHooks";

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

describe("useUser", () => {
  it("returns the signed-in user's profile", async () => {
    api.mockResolvedValue({ firstName: "Sam" });
    const { result } = renderQueryHook(() => useUser());

    await waitFor(() => {
      expect(result.current.data).toEqual({ firstName: "Sam" });
    });
    expect(api).toHaveBeenCalledWith("/users/getLoggedInUser", {
      schema: expect.anything() as unknown,
    });
  });

  it("returns null before the user has saved a profile", async () => {
    api.mockResolvedValue(null);
    const { result } = renderQueryHook(() => useUser());

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });
    expect(result.current.data).toBeNull();
  });

  it("asks for nothing until a user is signed in", () => {
    auth.userId = null;
    renderQueryHook(() => useUser());

    expect(api).not.toHaveBeenCalled();
  });
});
