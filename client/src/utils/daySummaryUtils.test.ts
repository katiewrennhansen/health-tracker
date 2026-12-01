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
  monthToDate,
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

describe("entriesForDay", () => {
  it("lists the day's workouts and drinks with a title and detail", () => {
    const entries = entriesForDay(
      {
        ...empty,
        activities: [workout("2026-11-21", 90), workout("2026-11-20", 30)],
        alcohol: [drinks("2026-11-21", 2)],
      },
      "2026-11-21",
    );

    expect(entries.map((e) => [e.kind, e.title, e.detail])).toEqual([
      ["workout", "Ride · 90 min", "Effort 6 · load 540"],
      ["alcohol", "2 drinks", "Logged for this day"],
    ]);
  });

  it("includes an injury that's still going, with its day number", () => {
    const [entry] = entriesForDay(
      { ...empty, injuries: [injury("2026-11-16", null)] },
      "2026-11-21",
    );
    expect(entry?.title).toBe("Knee injury · severity 3/10");
    expect(entry?.detail).toBe("Day 6 · ongoing");
  });

  it("leaves out an injury or illness that ended on or before the day", () => {
    const entries = entriesForDay(
      {
        ...empty,
        injuries: [injury("2026-11-10", "2026-11-21")],
        illnesses: [illness("2026-11-01", "2026-11-05")],
      },
      "2026-11-21",
    );
    expect(entries).toEqual([]);
  });

  it("includes a trip on both its leaving and return day", () => {
    const lists = { ...empty, travel: [trip("2026-11-19", "2026-11-21")] };
    expect(entriesForDay(lists, "2026-11-19")[0]?.detail).toBe(
      "Day 1 of trip · 1,600 m",
    );
    expect(entriesForDay(lists, "2026-11-21")[0]?.detail).toBe(
      "Day 3 of trip · 1,600 m",
    );
    expect(entriesForDay(lists, "2026-11-22")).toEqual([]);
  });
});

describe("monthToDate", () => {
  it("totals workouts, time and drinks from the 1st of the month to today", () => {
    const totals = monthToDate(
      {
        ...empty,
        activities: [
          workout("2026-10-31", 60), // last month: not counted
          workout("2026-11-01", 45),
          workout("2026-11-21", 90),
          workout("2026-11-22", 30), // after today: not counted
        ],
        alcohol: [drinks("2026-11-03", 2), drinks("2026-11-20", 4)],
      },
      "2026-11-21",
    );

    expect(totals.workouts).toBe(2);
    expect(totals.trainingMinutes).toBe(135);
    expect(totals.drinks).toBe(6);
  });

  it("counts calendar days injured, ill and travelling, within this month only", () => {
    const totals = monthToDate(
      {
        ...empty,
        // Oct 28 to still going: counts Nov 1–21 (21 days); the overlapping one adds nothing.
        injuries: [injury("2026-10-28", null), injury("2026-11-15", null)],
        // Ended Nov 4: counts Nov 1, 2 and 3.
        illnesses: [illness("2026-11-01", "2026-11-04")],
        // Nov 5–10, both ends included: 6 days.
        travel: [trip("2026-11-05", "2026-11-10")],
      },
      "2026-11-21",
    );

    expect(totals.daysInjured).toBe(21);
    expect(totals.daysIll).toBe(3);
    expect(totals.daysTravelling).toBe(6);
  });

  it("is all zeros with nothing logged", () => {
    expect(monthToDate(empty, "2026-11-21")).toEqual({
      workouts: 0,
      trainingMinutes: 0,
      daysTravelling: 0,
      drinks: 0,
      daysInjured: 0,
      daysIll: 0,
    });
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
