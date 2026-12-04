import request from "supertest";
import { createApp } from "../app.ts";
import { testReverifiedHeader, testUserHeader } from "./clerk-mock.ts";

/** The real app (routes, validation, error handler) for supertest. Clerk must be mocked first. */
export const app = createApp();

/**
 * Requests to the app as a signed-in user. Pair with `newUserId()` so each test has its own data.
 * `reverified` makes the user count as having verified in the last 10 minutes (for account deletion).
 */
export const asUser = (userId: string, { reverified = false } = {}) => {
  const headers = {
    [testUserHeader]: userId,
    ...(reverified ? { [testReverifiedHeader]: "true" } : {}),
  };
  return {
    get: (path: string) => request(app).get(path).set(headers),
    post: (path: string) => request(app).post(path).set(headers),
    put: (path: string) => request(app).put(path).set(headers),
    patch: (path: string) => request(app).patch(path).set(headers),
    delete: (path: string) => request(app).delete(path).set(headers),
  };
};
