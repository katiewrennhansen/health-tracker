import { act } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDeleteAccount } from "@/queries/useDeleteAccount";
import { renderQueryHook } from "@/test/queryHooks";

const clerk = vi.hoisted(() => ({
  getToken: vi.fn(() => Promise.resolve("token-123")),
  signOut: vi.fn(() => Promise.resolve()),
}));
vi.mock("@clerk/react", () => ({
  useAuth: () => ({ getToken: clerk.getToken }),
  useClerk: () => ({ signOut: clerk.signOut }),
  // Runs the action straight away and reads a Response's JSON, as the real hook does once the
  // user has verified (Clerk's prompt itself is Clerk's to test).
  useReverification:
    <A extends unknown[]>(fetcher: (...args: A) => Promise<unknown>) =>
    async (...args: A) => {
      const result = await fetcher(...args);
      return result instanceof Response ? (result.json() as unknown) : result;
    },
}));

const fetchMock = vi.fn();

/** Runs the delete and returns the error it ended with, if any. */
const runDelete = async () => {
  const { result } = renderQueryHook(() => useDeleteAccount());
  let error: unknown;
  await act(() =>
    result.current.mutateAsync().catch((e: unknown) => {
      error = e;
    }),
  );
  return error;
};

beforeEach(() => {
  vi.clearAllMocks();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useDeleteAccount", () => {
  it("DELETEs the account with the session token, then signs out", async () => {
    fetchMock.mockResolvedValue(Response.json({ deleted: true }));

    const error = await runDelete();

    expect(error).toBeUndefined();
    expect(fetchMock).toHaveBeenCalledWith("/api/users", {
      method: "DELETE",
      headers: { Authorization: "Bearer token-123" },
    });
    expect(clerk.signOut).toHaveBeenCalledWith({ redirectUrl: "/sign-up" });
  });

  it("fails, and stays signed in, when the server doesn't confirm the deletion", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ error: "Internal server error" }, { status: 500 }),
    );

    const error = await runDelete();

    expect(error).toEqual(new Error("The account wasn't deleted"));
    expect(clerk.signOut).not.toHaveBeenCalled();
  });
});
