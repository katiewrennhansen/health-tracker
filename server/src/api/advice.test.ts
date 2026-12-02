import { type IllnessInput, adviceSchema } from "@health-tracker/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { asUser } from "../test/api.ts";
import { newUserId } from "../test/new-user-id.ts";

vi.mock("@clerk/express", () => import("../test/clerk-mock.ts"));

/** The fixed "today" for these tests. The server checks `date` against the clock, so it's faked. */
const today = "2026-03-10";

const fever: IllnessInput = {
  startDate: today,
  endDate: null,
  severity: "mild",
  symptoms: ["fever"],
};

const getAdvice = async (userId: string) => {
  const res = await asUser(userId).get(`/api/advice?date=${today}`);
  return adviceSchema.parse(res.body);
};

beforeEach(() => {
  // Only Date is faked, so the database driver's timers keep working. Noon local time keeps
  // `today` the same calendar day in every time zone the tests might run in.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${today}T12:00:00`));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("GET /api/advice", () => {
  it("returns today's advice in the shared Advice shape", async () => {
    const res = await asUser(newUserId()).get(`/api/advice?date=${today}`);

    expect(res.status).toBe(200);
    expect(adviceSchema.parse(res.body).date).toBe(today);
  });

  it("returns 400 without a date", async () => {
    const res = await asUser(newUserId()).get("/api/advice");

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ error: "Invalid date" });
  });

  it("returns 400 for a date that isn't around today", async () => {
    const res = await asUser(newUserId()).get("/api/advice?date=2026-03-01");

    expect(res.status).toBe(400);
  });

  it("says rest when the user has an ongoing fever", async () => {
    const userId = newUserId();
    await asUser(userId).post("/api/illnesses").send(fever);

    expect((await getAdvice(userId)).readiness).toBe("rest");
  });

  it("ignores other users' data", async () => {
    const userId = newUserId();
    const before = await getAdvice(userId);

    // Another user's fever would force rest if it leaked into this user's advice.
    await asUser(newUserId()).post("/api/illnesses").send(fever);
    const after = await getAdvice(userId);

    expect(after.readiness).not.toBe("rest");
    expect(after).toEqual(before);
  });
});
