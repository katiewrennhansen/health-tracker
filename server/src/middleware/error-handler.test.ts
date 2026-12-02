import { afterEach, describe, expect, it, vi } from "vitest";
import type * as activitiesDb from "../db/activities.ts";
import { asUser } from "../test/api.ts";
import { newUserId } from "../test/new-user-id.ts";

vi.mock("@clerk/express", () => import("../test/clerk-mock.ts"));

// Make one handler fail unexpectedly; the rest of the module stays real.
vi.mock("../db/activities.ts", async (importOriginal) => ({
  ...(await importOriginal<typeof activitiesDb>()),
  getActivities: vi.fn(() =>
    Promise.reject(new Error("connection to 10.0.0.5:5432 refused")),
  ),
}));

afterEach(() => {
  vi.restoreAllMocks();
});

describe("errorHandler", () => {
  it("returns a generic 500 for unexpected errors and keeps the details on the server", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);

    const res = await asUser(newUserId()).get("/api/activities");

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Internal server error" });
    expect(res.text).not.toContain("10.0.0.5");
    expect(consoleError).toHaveBeenCalledWith(
      expect.objectContaining({
        message: "connection to 10.0.0.5:5432 refused",
      }),
    );
  });
});
