import { describe, expect, it } from "vitest";
import type { UserLogs } from "../logs.ts";
import { readinessFactors } from "./factors.ts";

const today = "2026-03-10";

const noLogs: UserLogs = {
  activities: [],
  checkIns: [],
  alcohol: [],
  illnesses: [],
  injuries: [],
  travel: [],
  averageSleepMinutes: null,
};

/** The soreness factor for today's check-in with this rating. */
const sorenessWith = (soreness: number) =>
  readinessFactors(
    { ...noLogs, checkIns: [{ date: today, sleepMinutes: 480, soreness }] },
    today,
  ).find((factor) => factor.key === "soreness");

describe("soreness", () => {
  it("doesn't limit readiness below 3", () => {
    expect(sorenessWith(2)).toMatchObject({
      detail: "2 of 5",
      effect: "none",
    });
  });

  it.each([3, 4])("limits readiness at %i", (rating) => {
    expect(sorenessWith(rating)).toMatchObject({
      detail: `${rating} of 5 · higher than ideal`,
      effect: "limits",
    });
  });

  it("has no effect before today's check-in", () => {
    expect(
      readinessFactors(noLogs, today).find((f) => f.key === "soreness"),
    ).toMatchObject({ detail: "No check-in yet today", effect: "none" });
  });
});
