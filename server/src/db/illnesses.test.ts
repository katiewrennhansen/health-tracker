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
