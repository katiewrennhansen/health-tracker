import { randomUUID } from "node:crypto";
import type { InjuryInput } from "@health-tracker/shared";
import { describe, expect, it } from "vitest";
import { newUserId } from "../test/new-user-id.ts";
import { isCheckViolation } from "./errors.ts";
import {
  createInjury,
  deleteInjury,
  getAllInjuries,
  updateInjury,
} from "./injuries.ts";

const knee: InjuryInput = {
  startDate: "2026-03-01",
  endDate: null,
  bodyArea: "knee",
  severity: 4,
};

const create = async (userId: string, input: Partial<InjuryInput> = {}) => {
  const row = await createInjury(userId, { ...knee, ...input });
  if (!row) throw new Error("injury was not created");
  return row;
};

describe("createInjury", () => {
  it("saves the injury and returns it without the user ID", async () => {
    const created = await create(newUserId());

    expect(created).toEqual({
      id: expect.any(String) as string,
      ...knee,
      createdAt: expect.any(Date) as Date,
      updatedAt: expect.any(Date) as Date,
    });
  });

  it("rejects an end date before the start date", async () => {
    const err: unknown = await createInjury(newUserId(), {
      ...knee,
      endDate: "2026-02-28",
    }).catch((e: unknown) => e);

    expect(isCheckViolation(err, "injuries_dates_check")).toBe(true);
  });

  it("rejects a severity outside 1 to 10", async () => {
    const err: unknown = await createInjury(newUserId(), {
      ...knee,
      severity: 0,
    }).catch((e: unknown) => e);

    expect(isCheckViolation(err, "injuries_severity_check")).toBe(true);
  });
});

describe("getAllInjuries", () => {
  it("returns only the user's injuries that aren't deleted, newest start first", async () => {
    const userId = newUserId();
    await create(userId, { startDate: "2026-01-10" });
    await create(userId, { startDate: "2026-02-10" });
    const deleted = await create(userId, { startDate: "2026-03-10" });
    await deleteInjury(userId, deleted.id);
    await create(newUserId(), { startDate: "2026-01-20" });

    const rows = await getAllInjuries(userId);

    expect(rows.map((r) => r.startDate)).toEqual(["2026-02-10", "2026-01-10"]);
  });
});

describe("updateInjury", () => {
  it("marks an injury healed by setting its end date", async () => {
    const userId = newUserId();
    const created = await create(userId);

    const updated = await updateInjury(userId, created.id, {
      endDate: "2026-03-20",
    });

    expect(updated).toEqual({
      ...created,
      endDate: "2026-03-20",
      updatedAt: expect.any(Date) as Date,
    });
  });

  it("returns null for another user's, an unknown or a deleted injury", async () => {
    const userId = newUserId();
    const created = await create(userId);
    const deleted = await create(userId);
    await deleteInjury(userId, deleted.id);

    expect(await updateInjury(newUserId(), created.id, { severity: 1 })).toBe(
      null,
    );
    expect(await updateInjury(userId, randomUUID(), { severity: 1 })).toBe(
      null,
    );
    expect(await updateInjury(userId, deleted.id, { severity: 1 })).toBe(null);
  });
});

describe("deleteInjury", () => {
  it("returns true once, then false when it is already deleted", async () => {
    const userId = newUserId();
    const created = await create(userId);

    expect(await deleteInjury(userId, created.id)).toBe(true);
    expect(await deleteInjury(userId, created.id)).toBe(false);
  });

  it("does not delete another user's injury", async () => {
    const owner = newUserId();
    const created = await create(owner);

    expect(await deleteInjury(newUserId(), created.id)).toBe(false);
    expect(await getAllInjuries(owner)).toEqual([created]);
  });
});

describe("getAllInjuries with a date range", () => {
  it("returns injuries that overlap the range, including ongoing ones", async () => {
    const userId = newUserId();
    await create(userId, { startDate: "2026-02-01", endDate: "2026-02-10" });
    await create(userId, { startDate: "2026-02-20", endDate: null });
    await create(userId, { startDate: "2026-04-02", endDate: null });

    const rows = await getAllInjuries(userId, {
      startDate: "2026-03-01",
      endDate: "2026-03-31",
    });

    expect(rows.map((r) => r.startDate)).toEqual(["2026-02-20"]);
  });
});
