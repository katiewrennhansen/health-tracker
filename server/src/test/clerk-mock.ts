import type { Request, RequestHandler } from "express";

/**
 * Stand-in for `@clerk/express` in the API tests, so they need no real Clerk session. Use it in a
 * test file with `vi.mock("@clerk/express", () => import("../test/clerk-mock.ts"))`. The signed-in
 * user is whatever ID the request sends in `testUserHeader`; a request without it is signed out.
 */
export const testUserHeader = "x-test-user-id";

export const clerkMiddleware = (): RequestHandler => (_req, _res, next) => {
  next();
};

export const getAuth = (req: Request) => ({
  userId: req.get(testUserHeader) ?? null,
});
