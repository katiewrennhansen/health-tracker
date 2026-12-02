import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { newUserId } from "../test/new-user-id.ts";
import {
  createAlcohol,
  deleteAlcohol,
  getAlcohol,
  updateAlcohol,
} from "./alcohol.ts";
import { isCheckViolation } from "./errors.ts";

const create = async (userId: string, date = "2026-03-10", drinks = 2) => {
  const row = await createAlcohol(userId, { date, drinks });
  if (!row) throw new Error("alcohol entry was not created");
  return row;
};

describe("createAlcohol", () => {
  it("saves the entry and returns it without the user ID", async () => {
    const created = await create(newUserId());

    expect(created).toEqual({
      id: expect.any(String) as string,
      date: "2026-03-10",
      drinks: 2,
      createdAt: expect.any(Date) as Date,
      updatedAt: expect.any(Date) as Date,
    });
  });

  it("rejects a drink count outside 1 to 50", async () => {
    const err: unknown = await createAlcohol(newUserId(), {
      date: "2026-03-10",
      drinks: 0,
    }).catch((e: unknown) => e);

    expect(isCheckViolation(err, "alcohol_drinks_check")).toBe(true);
  });
});

describe("getAlcohol", () => {
  it("returns only the user's entries that aren't deleted, newest first", async () => {
    const userId = newUserId();
    await create(userId, "2026-03-01");
    await create(userId, "2026-03-08");
    const deleted = await create(userId, "2026-03-09");
    await deleteAlcohol(userId, deleted.id);
    await create(newUserId(), "2026-03-05");

    const rows = await getAlcohol(userId);

    expect(rows.map((r) => r.date)).toEqual(["2026-03-08", "2026-03-01"]);
  });
});

describe("updateAlcohol", () => {
  it("changes only the fields in the patch", async () => {
    const userId = newUserId();
    const created = await create(userId);

    const updated = await updateAlcohol(userId, created.id, { drinks: 4 });

    expect(updated).toEqual({
      ...created,
      drinks: 4,
      updatedAt: expect.any(Date) as Date,
    });
  });

  it("returns null for another user's, an unknown or a deleted entry", async () => {
    const userId = newUserId();
    const created = await create(userId);
    const deleted = await create(userId);
    await deleteAlcohol(userId, deleted.id);

    expect(await updateAlcohol(newUserId(), created.id, { drinks: 1 })).toBe(
      null,
    );
    expect(await updateAlcohol(userId, randomUUID(), { drinks: 1 })).toBe(null);
    expect(await updateAlcohol(userId, deleted.id, { drinks: 1 })).toBe(null);
  });
});

describe("deleteAlcohol", () => {
  it("returns true once, then false when it is already deleted", async () => {
    const userId = newUserId();
    const created = await create(userId);

    expect(await deleteAlcohol(userId, created.id)).toBe(true);
    expect(await deleteAlcohol(userId, created.id)).toBe(false);
  });

  it("does not delete another user's entry", async () => {
    const owner = newUserId();
    const created = await create(owner);

    expect(await deleteAlcohol(newUserId(), created.id)).toBe(false);
    expect(await getAlcohol(owner)).toHaveLength(1);
  });
});

describe("getAlcohol with a date range", () => {
  it("returns only entries in the range, both ends included", async () => {
    const userId = newUserId();
    for (const date of [
      "2026-02-28",
      "2026-03-01",
      "2026-03-31",
      "2026-04-01",
    ]) {
      await create(userId, date);
    }

    const rows = await getAlcohol(userId, {
      startDate: "2026-03-01",
      endDate: "2026-03-31",
    });

    expect(rows.map((r) => r.date)).toEqual(["2026-03-31", "2026-03-01"]);
  });
});
