import type { Request, RequestHandler } from "express";
import { vi } from "vitest";

/**
 * Stand-in for `@clerk/express` in the API tests, so they need no real Clerk session or Clerk API.
 * Use it in a test file with `vi.mock("@clerk/express", () => import("../test/clerk-mock.ts"))`.
 *
 * The signed-in user is whatever ID the request sends in `testUserHeader`; a request without it is
 * signed out. Sending `testReverifiedHeader: "true"` means they verified in the last 10 minutes.
 */
export const testUserHeader = "x-test-user-id";
export const testReverifiedHeader = "x-test-reverified";

export const clerkMiddleware = (): RequestHandler => (_req, _res, next) => {
  next();
};

export const getAuth = (req: Request) => ({
  userId: req.get(testUserHeader) ?? null,
  has: ({ reverification }: { reverification?: string }) =>
    reverification === undefined || req.get(testReverifiedHeader) === "true",
});

/** A fake `clerkClient` with the Backend API call the server makes; a spy, so tests can check it. */
export const clerkClient = {
  users: {
    deleteUser: vi.fn((userId: string) => Promise.resolve({ id: userId })),
  },
};
