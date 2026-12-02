import request from "supertest";
import { createApp } from "../app.ts";
import { testUserHeader } from "./clerk-mock.ts";

/** The real app (routes, validation, error handler) for supertest. Clerk must be mocked first. */
export const app = createApp();

/** Requests to the app as a signed-in user. Pair with `newUserId()` so each test has its own data. */
export const asUser = (userId: string) => ({
  get: (path: string) => request(app).get(path).set(testUserHeader, userId),
  post: (path: string) => request(app).post(path).set(testUserHeader, userId),
  put: (path: string) => request(app).put(path).set(testUserHeader, userId),
  patch: (path: string) => request(app).patch(path).set(testUserHeader, userId),
  delete: (path: string) =>
    request(app).delete(path).set(testUserHeader, userId),
});
