import { randomUUID } from "node:crypto";
import type { TravelInput } from "@health-tracker/shared";
import { describe, expect, it } from "vitest";
import { newUserId } from "../test/new-user-id.ts";
import { isCheckViolation } from "./errors.ts";
import {
  createTravel,
  deleteTravel,
  getTravel,
  updateTravel,
} from "./travel.ts";

const trip: TravelInput = {
  startDate: "2026-03-01",
  endDate: "2026-03-08",
  destination: "Denver",
  altitudeM: 1609,
  timeZoneShift: -2,
  notes: null,
};

const create = async (userId: string, input: Partial<TravelInput> = {}) => {
  const row = await createTravel(userId, { ...trip, ...input });
  if (!row) throw new Error("trip was not created");
  return row;
};

describe("createTravel", () => {
  it("saves the trip and returns it without the user ID", async () => {
    const created = await create(newUserId());

    expect(created).toEqual({
      id: expect.any(String) as string,
      ...trip,
      createdAt: expect.any(Date) as Date,
      updatedAt: expect.any(Date) as Date,
    });
  });

  it("rejects an end date before the start date", async () => {
    const err: unknown = await createTravel(newUserId(), {
      ...trip,
      endDate: "2026-02-01",
    }).catch((e: unknown) => e);

    expect(isCheckViolation(err, "travel_dates_check")).toBe(true);
  });
});

describe("getTravel", () => {
  it("returns only the user's trips that aren't deleted, newest start first", async () => {
    const userId = newUserId();
    await create(userId, { startDate: "2026-01-10", endDate: null });
    await create(userId, { startDate: "2026-02-10", endDate: null });
    const deleted = await create(userId, {
      startDate: "2026-03-10",
      endDate: null,
    });
    await deleteTravel(userId, deleted.id);
    await create(newUserId(), { startDate: "2026-01-20" });

    const rows = await getTravel(userId);

    expect(rows.map((r) => r.startDate)).toEqual(["2026-02-10", "2026-01-10"]);
  });
});

describe("updateTravel", () => {
  it("changes only the fields in the patch", async () => {
    const userId = newUserId();
    const created = await create(userId);

    const updated = await updateTravel(userId, created.id, {
      notes: "Slept badly the first night",
    });

    expect(updated).toEqual({
      ...created,
      notes: "Slept badly the first night",
      updatedAt: expect.any(Date) as Date,
    });
  });

  it("returns null for another user's, an unknown or a deleted trip", async () => {
    const userId = newUserId();
    const created = await create(userId);
    const deleted = await create(userId);
    await deleteTravel(userId, deleted.id);

    expect(
      await updateTravel(newUserId(), created.id, { destination: "Oslo" }),
    ).toBeNull();
    expect(
      await updateTravel(userId, randomUUID(), { destination: "Oslo" }),
    ).toBeNull();
    expect(
      await updateTravel(userId, deleted.id, { destination: "Oslo" }),
    ).toBeNull();
  });
});

describe("deleteTravel", () => {
  it("returns true once, then false when it is already deleted", async () => {
    const userId = newUserId();
    const created = await create(userId);

    expect(await deleteTravel(userId, created.id)).toBe(true);
    expect(await deleteTravel(userId, created.id)).toBe(false);
  });

  it("does not delete another user's trip", async () => {
    const owner = newUserId();
    const created = await create(owner);

    expect(await deleteTravel(newUserId(), created.id)).toBe(false);
    expect(await getTravel(owner)).toEqual([created]);
  });
});

describe("getTravel with a date range", () => {
  it("returns trips that overlap the range", async () => {
    const userId = newUserId();
    await create(userId, { startDate: "2026-02-01", endDate: "2026-02-08" });
    await create(userId, { startDate: "2026-02-27", endDate: "2026-03-04" });
    await create(userId, { startDate: "2026-04-01", endDate: "2026-04-03" });

    const rows = await getTravel(userId, {
      startDate: "2026-03-01",
      endDate: "2026-03-31",
    });

    expect(rows.map((r) => r.startDate)).toEqual(["2026-02-27"]);
  });

  it("includes a trip on its return day", async () => {
    const userId = newUserId();
    await create(userId, { startDate: "2026-02-25", endDate: "2026-03-01" });

    const rows = await getTravel(userId, {
      startDate: "2026-03-01",
      endDate: "2026-03-01",
    });

    expect(rows.map((r) => r.startDate)).toEqual(["2026-02-25"]);
  });
});
