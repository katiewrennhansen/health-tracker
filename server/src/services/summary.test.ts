import { describe, expect, it } from "vitest";
import type { UserLogs } from "@health-tracker/shared";
import { weekSummary } from "./summary.ts";

/** "Today" for every test: the week is Mar 4 to Mar 10. */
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

const run = (date: string, durationMinutes: number) => ({
  date,
  durationMinutes,
  effort: 5,
});

const trip = (startDate: string, endDate: string | null) => ({
  startDate,
  endDate,
  destination: "Denver",
  altitudeM: null,
  timeZoneShift: null,
});

const illness = (startDate: string, endDate: string | null) => ({
  startDate,
  endDate,
  severity: "mild" as const,
  symptoms: ["cough" as const],
});

const injury = (startDate: string, endDate: string | null) => ({
  startDate,
  endDate,
  bodyArea: "knee" as const,
  severity: 3,
});

describe("weekSummary", () => {
  it("is all zeros with nothing logged", () => {
    expect(weekSummary(noLogs, today)).toEqual({
      workouts: 0,
      trainingMinutes: 0,
      drinks: 0,
      travelDays: 0,
      illnessDays: 0,
      injuryDays: 0,
    });
  });

  it("counts the workouts, minutes and drinks from today and the 6 days before", () => {
    const logs = {
      ...noLogs,
      // The logs cover 5 weeks of workouts; only the week's count.
      activities: [
        run(today, 30),
        run("2026-03-04", 45),
        run("2026-03-03", 90),
      ],
      alcohol: [
        { date: today, drinks: 2 },
        { date: "2026-03-05", drinks: 1 },
        { date: "2026-03-03", drinks: 5 },
      ],
    };

    expect(weekSummary(logs, today)).toMatchObject({
      workouts: 2,
      trainingMinutes: 75,
      drinks: 3,
    });
  });

  it("counts a trip's day home, but not an illness's or injury's end date", () => {
    const logs = {
      ...noLogs,
      travel: [trip("2026-03-05", "2026-03-07")],
      illnesses: [illness("2026-03-05", "2026-03-07")],
      injuries: [injury("2026-03-05", "2026-03-07")],
    };

    expect(weekSummary(logs, today)).toMatchObject({
      travelDays: 3,
      illnessDays: 2,
      injuryDays: 2,
    });
  });

  it("counts only the week's days for spans that started earlier or are still going", () => {
    const logs = {
      ...noLogs,
      // Started before the week: only Mar 4 to Mar 6 count.
      travel: [trip("2026-02-20", "2026-03-06")],
      // Still going: Mar 8 to Mar 10 count.
      illnesses: [illness("2026-03-08", null)],
    };

    expect(weekSummary(logs, today)).toMatchObject({
      travelDays: 3,
      illnessDays: 3,
    });
  });

  it("counts a day once when spans overlap", () => {
    const logs = {
      ...noLogs,
      injuries: [
        injury("2026-03-04", "2026-03-07"),
        injury("2026-03-05", "2026-03-09"),
      ],
    };

    // Mar 4 to Mar 8: the second heals on the 9th.
    expect(weekSummary(logs, today).injuryDays).toBe(5);
  });
});
