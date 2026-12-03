import { randomUUID } from "node:crypto";
import type { ActivityInput } from "@health-tracker/shared";
import { describe, expect, it } from "vitest";
import { newUserId } from "../test/new-user-id.ts";
import {
  createActivity,
  deleteActivity,
  getActivities,
  updateActivity,
} from "./activities.ts";
import { isCheckViolation } from "./errors.ts";

const run: ActivityInput = {
  date: "2026-03-10",
  type: "run",
  durationMinutes: 45,
  effort: 6,
};

describe("createActivity", () => {
  it("saves the activity and returns it without the user ID", async () => {
    const userId = newUserId();

    const created = await createActivity(userId, run);

    expect(created).toEqual({
      id: expect.any(String) as string,
      ...run,
      createdAt: expect.any(Date) as Date,
    });
    expect(created).not.toHaveProperty("userId");
  });

  it("rejects values outside the table's checks", async () => {
    const err: unknown = await createActivity(newUserId(), {
      ...run,
      effort: 11,
    }).catch((e: unknown) => e);

    expect(isCheckViolation(err, "activities_effort_check")).toBe(true);
  });
});

describe("getActivities", () => {
  it("returns one page: `limit` activities after skipping `offset`", async () => {
    const userId = newUserId();
    for (const date of ["2026-03-01", "2026-03-02", "2026-03-03"]) {
      await createActivity(userId, { ...run, date });
    }

    const page = await getActivities(userId, { limit: 1, offset: 1 });

    expect(page.map((r) => r.date)).toEqual(["2026-03-02"]);
  });

  it("keeps one order for activities on the same date and time, so pages don't overlap", async () => {
    const userId = newUserId();
    // Created together, so several can share a `createdAt`; `id` breaks the tie.
    await Promise.all(
      Array.from({ length: 6 }, () => createActivity(userId, run)),
    );

    const pages = [
      await getActivities(userId, { limit: 2, offset: 0 }),
      await getActivities(userId, { limit: 2, offset: 2 }),
      await getActivities(userId, { limit: 2, offset: 4 }),
    ];
    const ids = pages.flat().map((r) => r.id);

    expect(new Set(ids).size).toBe(6);
  });

  it("returns only the user's activities, newest date first", async () => {
    const userId = newUserId();
    await createActivity(userId, { ...run, date: "2026-03-01" });
    await createActivity(userId, { ...run, date: "2026-03-05" });
    await createActivity(newUserId(), { ...run, date: "2026-03-03" });

    const rows = await getActivities(userId);

    expect(rows.map((r) => r.date)).toEqual(["2026-03-05", "2026-03-01"]);
  });

  it("orders activities on the same date by most recently created", async () => {
    const userId = newUserId();
    const first = await createActivity(userId, run);
    const second = await createActivity(userId, { ...run, type: "swim" });

    const rows = await getActivities(userId);

    expect(rows.map((r) => r.id)).toEqual([second.id, first.id]);
  });

  it("filters by an inclusive date range, either end optional", async () => {
    const userId = newUserId();
    for (const date of ["2026-03-01", "2026-03-05", "2026-03-09"]) {
      await createActivity(userId, { ...run, date });
    }
    const dates = async (range: Parameters<typeof getActivities>[1]) =>
      (await getActivities(userId, range)).map((r) => r.date);

    expect(
      await dates({ startDate: "2026-03-05", endDate: "2026-03-09" }),
    ).toEqual(["2026-03-09", "2026-03-05"]);
    expect(await dates({ startDate: "2026-03-02" })).toEqual([
      "2026-03-09",
      "2026-03-05",
    ]);
    expect(await dates({ endDate: "2026-03-05" })).toEqual([
      "2026-03-05",
      "2026-03-01",
    ]);
  });

  it("leaves out deleted activities", async () => {
    const userId = newUserId();
    const kept = await createActivity(userId, run);
    const deleted = await createActivity(userId, run);
    await deleteActivity(userId, deleted.id);

    const rows = await getActivities(userId);

    expect(rows.map((r) => r.id)).toEqual([kept.id]);
  });
});

describe("updateActivity", () => {
  it("changes only the fields in the patch", async () => {
    const userId = newUserId();
    const created = await createActivity(userId, run);

    const updated = await updateActivity(userId, created.id, { effort: 9 });

    expect(updated).toEqual({ ...created, effort: 9 });
  });

  it("returns null for another user's activity and leaves it unchanged", async () => {
    const owner = newUserId();
    const created = await createActivity(owner, run);

    const updated = await updateActivity(newUserId(), created.id, {
      effort: 1,
    });

    expect(updated).toBeNull();
    expect(await getActivities(owner)).toEqual([created]);
  });

  it("returns null for an unknown ID", async () => {
    expect(await updateActivity(newUserId(), randomUUID(), { effort: 2 })).toBe(
      null,
    );
  });

  it("returns null for a deleted activity", async () => {
    const userId = newUserId();
    const created = await createActivity(userId, run);
    await deleteActivity(userId, created.id);

    expect(await updateActivity(userId, created.id, { effort: 2 })).toBeNull();
  });
});

describe("deleteActivity", () => {
  it("returns true once, then false when it is already deleted", async () => {
    const userId = newUserId();
    const created = await createActivity(userId, run);

    expect(await deleteActivity(userId, created.id)).toBe(true);
    expect(await deleteActivity(userId, created.id)).toBe(false);
  });

  it("does not delete another user's activity", async () => {
    const owner = newUserId();
    const created = await createActivity(owner, run);

    expect(await deleteActivity(newUserId(), created.id)).toBe(false);
    expect(await getActivities(owner)).toEqual([created]);
  });
});
