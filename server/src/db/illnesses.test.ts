import { randomUUID } from "node:crypto";
import type { IllnessInput } from "@health-tracker/shared";
import { describe, expect, it } from "vitest";
import { newUserId } from "../test/new-user-id.ts";
import { isCheckViolation } from "./errors.ts";
import {
  createIllness,
  deleteIllness,
  getIllnesses,
  updateIllness,
} from "./illnesses.ts";

const cold: IllnessInput = {
  startDate: "2026-03-01",
  endDate: null,
  severity: "mild",
  symptoms: ["cough", "sore_throat"],
};

const create = async (userId: string, input: Partial<IllnessInput> = {}) => {
  const row = await createIllness(userId, { ...cold, ...input });
  if (!row) throw new Error("illness was not created");
  return row;
};

describe("createIllness", () => {
  it("saves the illness, keeping the symptoms array, and returns it without the user ID", async () => {
    const created = await create(newUserId());

    expect(created).toEqual({
      id: expect.any(String) as string,
      ...cold,
      createdAt: expect.any(Date) as Date,
      updatedAt: expect.any(Date) as Date,
    });
  });

  it("rejects an end date before the start date", async () => {
    const err: unknown = await createIllness(newUserId(), {
      ...cold,
      endDate: "2026-02-01",
    }).catch((e: unknown) => e);

    expect(isCheckViolation(err, "illnesses_dates_check")).toBe(true);
  });
});

describe("getIllnesses", () => {
  it("returns only the user's illnesses that aren't deleted, newest start first", async () => {
    const userId = newUserId();
    await create(userId, { startDate: "2026-01-10" });
    await create(userId, { startDate: "2026-02-10" });
    const deleted = await create(userId, { startDate: "2026-03-10" });
    await deleteIllness(userId, deleted.id);
    await create(newUserId(), { startDate: "2026-01-20" });

    const rows = await getIllnesses(userId);

    expect(rows.map((r) => r.startDate)).toEqual(["2026-02-10", "2026-01-10"]);
  });
});

describe("updateIllness", () => {
  it("changes only the fields in the patch", async () => {
    const userId = newUserId();
    const created = await create(userId);

    const updated = await updateIllness(userId, created.id, {
      severity: "severe",
      symptoms: ["fever"],
    });

    expect(updated).toEqual({
      ...created,
      severity: "severe",
      symptoms: ["fever"],
      updatedAt: expect.any(Date) as Date,
    });
  });

  it("returns null for another user's, an unknown or a deleted illness", async () => {
    const userId = newUserId();
    const created = await create(userId);
    const deleted = await create(userId);
    await deleteIllness(userId, deleted.id);

    expect(
      await updateIllness(newUserId(), created.id, { severity: "moderate" }),
    ).toBeNull();
    expect(
      await updateIllness(userId, randomUUID(), { severity: "moderate" }),
    ).toBeNull();
    expect(
      await updateIllness(userId, deleted.id, { severity: "moderate" }),
    ).toBeNull();
  });
});

describe("deleteIllness", () => {
  it("returns true once, then false when it is already deleted", async () => {
    const userId = newUserId();
    const created = await create(userId);

    expect(await deleteIllness(userId, created.id)).toBe(true);
    expect(await deleteIllness(userId, created.id)).toBe(false);
  });

  it("does not delete another user's illness", async () => {
    const owner = newUserId();
    const created = await create(owner);

    expect(await deleteIllness(newUserId(), created.id)).toBe(false);
    expect(await getIllnesses(owner)).toEqual([created]);
  });
});

describe("getIllnesses with a date range", () => {
  it("returns illnesses that overlap the range, including ongoing ones", async () => {
    const userId = newUserId();
    // Range: Mar 1 – Mar 31.
    await create(userId, { startDate: "2026-02-20", endDate: "2026-02-28" }); // ended before
    await create(userId, { startDate: "2026-02-25", endDate: "2026-03-03" }); // runs into March
    await create(userId, { startDate: "2026-03-10", endDate: null }); // ongoing
    await create(userId, { startDate: "2026-03-28", endDate: "2026-04-05" }); // runs out of March
    await create(userId, { startDate: "2026-04-01", endDate: null }); // starts after

    const rows = await getIllnesses(userId, {
      startDate: "2026-03-01",
      endDate: "2026-03-31",
    });

    expect(rows.map((r) => r.startDate)).toEqual([
      "2026-03-28",
      "2026-03-10",
      "2026-02-25",
    ]);
  });

  it("treats the end date as the first day it's over, like the advice does", async () => {
    const userId = newUserId();
    // Ended Mar 1: over by the range's first day, so left out.
    await create(userId, { startDate: "2026-02-20", endDate: "2026-03-01" });
    // Ended Mar 2: still ill on Mar 1.
    await create(userId, { startDate: "2026-02-22", endDate: "2026-03-02" });
    // Starts on the range's last day.
    await create(userId, { startDate: "2026-03-31", endDate: null });

    const rows = await getIllnesses(userId, {
      startDate: "2026-03-01",
      endDate: "2026-03-31",
    });

    expect(rows.map((r) => r.startDate)).toEqual(["2026-03-31", "2026-02-22"]);
  });

  it("leaves out an illness marked over today when asking for today", async () => {
    const userId = newUserId();
    await create(userId, { startDate: "2026-03-01", endDate: "2026-03-10" });

    const rows = await getIllnesses(userId, {
      startDate: "2026-03-10",
      endDate: "2026-03-10",
    });

    expect(rows).toEqual([]);
  });

  it("accepts just one end of the range", async () => {
    const userId = newUserId();
    await create(userId, { startDate: "2026-02-01", endDate: "2026-02-05" });
    await create(userId, { startDate: "2026-03-10", endDate: null });

    const from = await getIllnesses(userId, { startDate: "2026-03-01" });
    const until = await getIllnesses(userId, { endDate: "2026-02-28" });

    expect(from.map((r) => r.startDate)).toEqual(["2026-03-10"]);
    expect(until.map((r) => r.startDate)).toEqual(["2026-02-01"]);
  });
});
