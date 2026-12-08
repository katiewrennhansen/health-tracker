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
  firstActivityDate: null,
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

describe("training load", () => {
  /** The training load factor for workouts of load 2,000 a week since `firstActivityDate`. */
  const trainingLoadWith = (
    dates: string[],
    firstActivityDate: string | null,
  ) =>
    readinessFactors(
      {
        ...noLogs,
        activities: dates.map((date) => ({
          date,
          durationMinutes: 400,
          effort: 5,
        })),
        firstActivityDate,
      },
      today,
    ).find((factor) => factor.key === "trainingLoad");

  it("says there are no workouts yet before the first one", () => {
    expect(trainingLoadWith([], null)).toMatchObject({
      detail: "No workouts logged yet",
      effect: "none",
    });
  });

  it("is neutral while the baseline builds, even for a big first week", () => {
    // Started Mar 1, so only 1 full week (Mar 1 to 3 is a part week) before this week (Mar 4 to 10).
    expect(trainingLoadWith(["2026-03-01", today], "2026-02-24")).toMatchObject(
      {
        detail: "2,000 this week · building your baseline (1 of 2 weeks)",
        effect: "none",
      },
    );
  });

  it("compares with the usual week once there are 2 weeks", () => {
    expect(
      trainingLoadWith(["2026-02-23", "2026-03-01", today], "2026-02-17"),
    ).toMatchObject({
      detail: "2,000 this week · usual 2,000",
      effect: "none",
    });
  });
});
