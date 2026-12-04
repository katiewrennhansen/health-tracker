import { act } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { userQueryKey } from "@/queries/useUser";
import { useUserMutations } from "@/queries/useUserMutations";
import { renderQueryHook } from "@/test/queryHooks";

const api = vi.hoisted(() => vi.fn());
vi.mock("@/queries/useApi", () => ({ useApi: () => api }));

const profile = {
  firstName: "Sam",
  lastName: "Lee",
  email: "sam@example.com",
  age: 34,
  heightCm: 172.5,
  weightKg: 68.2,
  city: null,
  state: null,
  country: null,
};

beforeEach(() => {
  api.mockReset();
});

describe("useUserMutations", () => {
  it("saveUser PUTs the whole profile, then refreshes the user", async () => {
    api.mockResolvedValue({ id: "user_1", ...profile });
    const { result, invalidate } = renderQueryHook(() => useUserMutations());

    await act(() => result.current.saveUser.mutateAsync(profile));

    expect(api).toHaveBeenCalledWith("/users", {
      method: "PUT",
      body: profile,
      schema: expect.anything() as unknown,
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: userQueryKey });
  });

  it("passes on a failed save and leaves the cache alone", async () => {
    api.mockRejectedValue(new Error("PUT failed with 500"));
    const { result, invalidate } = renderQueryHook(() => useUserMutations());

    await act(async () => {
      await expect(
        result.current.saveUser.mutateAsync(profile),
      ).rejects.toThrow("PUT failed with 500");
    });
    expect(invalidate).not.toHaveBeenCalled();
  });
});
