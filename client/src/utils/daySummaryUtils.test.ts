import type {
  Activity,
  Alcohol,
  Illness,
  Injury,
  Travel,
} from "@health-tracker/shared";
import { describe, expect, it } from "vitest";
import {
  type LoggedLists,
  entriesForDay,
  formatDuration,
} from "./daySummaryUtils";

const stamps = {
  createdAt: "2026-11-01T00:00:00Z",
  updatedAt: "2026-11-01T00:00:00Z",
};
const workout = (
  date: string,
  durationMinutes: number,
  effort = 6,
): Activity => ({
  id: `w-${date}-${durationMinutes}`,
  date,
  type: "ride",
  durationMinutes,
  effort,
  ...stamps,
});
const drinks = (date: string, count: number): Alcohol => ({
  id: `a-${date}`,
  date,
  drinks: count,
  ...stamps,
});
const injury = (startDate: string, endDate: string | null): Injury => ({
  id: `i-${startDate}`,
  startDate,
  endDate,
  bodyArea: "knee",
  severity: 3,
  ...stamps,
});
const illness = (startDate: string, endDate: string | null): Illness => ({
  id: `s-${startDate}`,
  startDate,
  endDate,
  severity: "mild",
  symptoms: ["cough"],
  ...stamps,
});
const trip = (startDate: string, endDate: string | null): Travel => ({
  id: `t-${startDate}`,
  startDate,
  endDate,
  destination: "Denver",
  altitudeM: 1600,
  timeZoneShift: -2,
  notes: null,
  ...stamps,
});

const empty: LoggedLists = {
  activities: [],
  alcohol: [],
  illnesses: [],
  injuries: [],
  travel: [],
};

// entriesForDay is given only the day's entries (the server filters by date), so these tests cover
// the lines it builds, not which entries belong to the day.
describe("entriesForDay", () => {
  it("lists workouts, drinks, travel, illness and injury, in that order", () => {
    const entries = entriesForDay(
      {
        activities: [workout("2026-11-21", 90)],
        alcohol: [drinks("2026-11-21", 2)],
        travel: [trip("2026-11-19", "2026-11-23")],
        illnesses: [illness("2026-11-20", null)],
        injuries: [injury("2026-11-16", null)],
      },
      "2026-11-21",
    );

    expect(entries.map((e) => [e.kind, e.title, e.detail])).toEqual([
      ["workout", "Ride · 90 min", "Effort 6 · load 540"],
      ["alcohol", "2 drinks", "Logged for this day"],
      ["travel", "Denver", "Day 3 of trip · 1,600 m"],
      ["illness", "Illness · Mild", "Day 2 · ongoing"],
      ["injury", "Knee injury · severity 3/10", "Day 6 · ongoing"],
    ]);
  });

  it("says 1 drink, not 1 drinks", () => {
    const [entry] = entriesForDay(
      { ...empty, alcohol: [drinks("2026-11-21", 1)] },
      "2026-11-21",
    );
    expect(entry?.title).toBe("1 drink");
  });

  it("leaves out a trip's altitude when it isn't known", () => {
    const [entry] = entriesForDay(
      {
        ...empty,
        travel: [{ ...trip("2026-11-21", null), altitudeM: null }],
      },
      "2026-11-21",
    );
    expect(entry?.detail).toBe("Day 1 of trip");
  });

  it("is empty with nothing logged", () => {
    expect(entriesForDay(empty, "2026-11-21")).toEqual([]);
  });
});

describe("formatDuration", () => {
  it.each([
    [930, "15 h 30 m"],
    [60, "1 h 0 m"],
    [45, "45 m"],
    [0, "0 m"],
  ])("formats %i minutes as %s", (minutes, text) => {
    expect(formatDuration(minutes)).toBe(text);
  });
});
