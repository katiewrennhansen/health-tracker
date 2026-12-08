import { randomUUID } from "node:crypto";
import type { CheckInInput } from "@health-tracker/shared";
import { describe, expect, it } from "vitest";
import { newUserId } from "../test/new-user-id.ts";
import {
  createCheckIn,
  getAllCheckIns,
  getAverageSleep,
  oneCheckInPerDay,
  updateCheckIn,
} from "./check-ins.ts";
import { isCheckViolation, isUniqueViolation } from "./errors.ts";

const checkIn: CheckInInput = {
  date: "2026-03-10",
  sleepMinutes: 450,
  mood: 4,
  energy: 3,
  soreness: 2,
  stress: 3,
};

describe("createCheckIn", () => {
  it("saves the check-in and returns it without the user ID", async () => {
    const created = await createCheckIn(newUserId(), checkIn);

    expect(created).toEqual({
      id: expect.any(String) as string,
      ...checkIn,
      createdAt: expect.any(Date) as Date,
      updatedAt: expect.any(Date) as Date,
    });
    expect(created).not.toHaveProperty("userId");
  });

  it("allows only one check-in per user per day", async () => {
    const userId = newUserId();
    await createCheckIn(userId, checkIn);

    const err: unknown = await createCheckIn(userId, checkIn).catch(
      (e: unknown) => e,
    );

    expect(isUniqueViolation(err, oneCheckInPerDay)).toBe(true);
  });

  it("lets different users check in on the same day", async () => {
    await createCheckIn(newUserId(), checkIn);

    await expect(createCheckIn(newUserId(), checkIn)).resolves.toBeDefined();
  });

  it("rejects ratings outside 1 to 5", async () => {
    const err: unknown = await createCheckIn(newUserId(), {
      ...checkIn,
      mood: 6,
    }).catch((e: unknown) => e);

    expect(isCheckViolation(err, "daily_checkins_mood_check")).toBe(true);
  });
});

describe("getAllCheckIns", () => {
  it("returns only the user's check-ins, newest first", async () => {
    const userId = newUserId();
    await createCheckIn(userId, { ...checkIn, date: "2026-03-01" });
    await createCheckIn(userId, { ...checkIn, date: "2026-03-09" });
    await createCheckIn(newUserId(), { ...checkIn, date: "2026-03-05" });

    const rows = await getAllCheckIns(userId);

    expect(rows.map((r) => r.date)).toEqual(["2026-03-09", "2026-03-01"]);
  });
});

describe("updateCheckIn", () => {
  it("changes only the fields in the patch", async () => {
    const userId = newUserId();
    const created = await createCheckIn(userId, checkIn);
    if (!created) throw new Error("check-in was not created");

    const updated = await updateCheckIn(userId, created.id, { mood: 5 });

    expect(updated).toEqual({
      ...created,
      mood: 5,
      updatedAt: expect.any(Date) as Date,
    });
    // Both writes can land in the same millisecond, so only check it didn't go backwards.
    expect(updated?.updatedAt.getTime()).toBeGreaterThanOrEqual(
      created.updatedAt.getTime(),
    );
  });

  it("returns null for another user's check-in", async () => {
    const owner = newUserId();
    const created = await createCheckIn(owner, checkIn);
    if (!created) throw new Error("check-in was not created");

    expect(await updateCheckIn(newUserId(), created.id, { mood: 1 })).toBe(
      null,
    );
    expect(await getAllCheckIns(owner)).toEqual([created]);
  });

  it("returns null for an unknown ID", async () => {
    expect(await updateCheckIn(newUserId(), randomUUID(), { mood: 1 })).toBe(
      null,
    );
  });

  it("rejects moving a check-in onto a day that already has one", async () => {
    const userId = newUserId();
    await createCheckIn(userId, { ...checkIn, date: "2026-03-01" });
    const second = await createCheckIn(userId, {
      ...checkIn,
      date: "2026-03-02",
    });
    if (!second) throw new Error("check-in was not created");

    const err: unknown = await updateCheckIn(userId, second.id, {
      date: "2026-03-01",
    }).catch((e: unknown) => e);

    expect(isUniqueViolation(err, oneCheckInPerDay)).toBe(true);
  });
});

describe("getAllCheckIns with a date range", () => {
  it("returns only check-ins in the range, both ends included", async () => {
    const userId = newUserId();
    for (const date of [
      "2026-02-28",
      "2026-03-01",
      "2026-03-31",
      "2026-04-01",
    ]) {
      await createCheckIn(userId, { ...checkIn, date });
    }

    const rows = await getAllCheckIns(userId, {
      startDate: "2026-03-01",
      endDate: "2026-03-31",
    });

    expect(rows.map((r) => r.date)).toEqual(["2026-03-31", "2026-03-01"]);
  });
});

describe("getAverageSleep", () => {
  const today = "2026-03-10";
  const night = (date: string, hours: number) => ({
    ...checkIn,
    date,
    sleepMinutes: hours * 60,
  });

  it("is null with no check-ins", async () => {
    expect(await getAverageSleep(newUserId(), today)).toBeNull();
  });

  it("averages only the days checked in, up to today", async () => {
    const userId = newUserId();
    // 4, 6 and 10 hours on the 3 days checked in average 6.67 hours.
    await createCheckIn(userId, night("2026-01-05", 4));
    await createCheckIn(userId, night("2026-03-05", 6));
    await createCheckIn(userId, night(today, 10));
    // After today doesn't count.
    await createCheckIn(userId, night("2026-03-11", 1));

    expect(await getAverageSleep(userId, today)).toBe(400);
  });

  it("never includes another user's check-ins", async () => {
    await createCheckIn(newUserId(), night(today, 9));

    expect(await getAverageSleep(newUserId(), today)).toBeNull();
  });
});
