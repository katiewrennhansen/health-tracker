import { describe, expect, it } from "vitest";
import { newUserId } from "../test/new-user-id.ts";
import { createActivity, deleteActivity } from "./activities.ts";
import { createAlcohol } from "./alcohol.ts";
import { createCheckIn } from "./check-ins.ts";
import { createIllness } from "./illnesses.ts";
import { createInjury } from "./injuries.ts";
import { getSummary, getWeekSummary } from "./summary.ts";
import { createTravel } from "./travel.ts";

/**
 * "Today" for every test. With today's check-in done the week is Mar 4 to Mar 10; without it, Mar 3
 * to Mar 9.
 */
const today = "2026-03-10";

const nothing = {
  workouts: 0,
  trainingMinutes: 0,
  drinks: 0,
  travelDays: 0,
  injuryDays: 0,
  illnessDays: 0,
};

const run = (date: string, durationMinutes: number) => ({
  date,
  type: "run" as const,
  durationMinutes,
  effort: 5,
});

const trip = (startDate: string, endDate: string | null) => ({
  startDate,
  endDate,
  destination: "Denver",
  altitudeM: null,
  timeZoneShift: null,
  notes: null,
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

/** A check-in for `date` with `hours` of sleep. */
const night = (date: string, hours = 8) => ({
  date,
  sleepMinutes: hours * 60,
  mood: 3,
  energy: 3,
  soreness: 2,
  stress: 2,
});

describe("getWeekSummary", () => {
  it("is all zeros with nothing logged", async () => {
    expect(await getWeekSummary(newUserId(), today)).toEqual(nothing);
  });

  it("covers the 7 days ending today once today's check-in is done", async () => {
    const userId = newUserId();
    await createCheckIn(userId, night(today));
    await createActivity(userId, run(today, 30));
    await createActivity(userId, run("2026-03-04", 45));
    // Just outside the week (Mar 4 to Mar 10).
    await createActivity(userId, run("2026-03-03", 90));
    await createAlcohol(userId, { date: today, drinks: 2 });

    expect(await getWeekSummary(userId, today)).toMatchObject({
      workouts: 2,
      trainingMinutes: 75,
      drinks: 2,
    });
  });

  it("covers the 7 days ending yesterday until today's check-in is done", async () => {
    const userId = newUserId();
    // Today isn't in the week yet (Mar 3 to Mar 9).
    await createActivity(userId, run(today, 30));
    await createActivity(userId, run("2026-03-03", 90));
    await createAlcohol(userId, { date: "2026-03-09", drinks: 3 });

    expect(await getWeekSummary(userId, today)).toMatchObject({
      workouts: 1,
      trainingMinutes: 90,
      drinks: 3,
    });
  });

  it("leaves out deleted entries", async () => {
    const userId = newUserId();
    await createCheckIn(userId, night(today));
    const deleted = await createActivity(userId, run(today, 60));
    if (!deleted) throw new Error("workout was not created");
    await deleteActivity(userId, deleted.id);

    expect((await getWeekSummary(userId, today)).workouts).toBe(0);
  });

  it("counts a trip's day home, but not an illness's or injury's end date", async () => {
    const userId = newUserId();
    await createCheckIn(userId, night(today));
    await createTravel(userId, trip("2026-03-05", "2026-03-07"));
    await createIllness(userId, illness("2026-03-05", "2026-03-07"));
    await createInjury(userId, injury("2026-03-05", "2026-03-07"));

    expect(await getWeekSummary(userId, today)).toMatchObject({
      travelDays: 3,
      illnessDays: 2,
      injuryDays: 2,
    });
  });

  it("counts only the week's days for spans that started earlier or are still going", async () => {
    const userId = newUserId();
    await createCheckIn(userId, night(today));
    // Started before the week: only Mar 4 to Mar 6 count.
    await createTravel(userId, trip("2026-02-20", "2026-03-06"));
    // Still going: Mar 8 to Mar 10 count.
    await createIllness(userId, illness("2026-03-08", null));

    expect(await getWeekSummary(userId, today)).toMatchObject({
      travelDays: 3,
      illnessDays: 3,
    });
  });

  it("counts a day once when spans overlap", async () => {
    const userId = newUserId();
    await createCheckIn(userId, night(today));
    await createInjury(userId, injury("2026-03-04", "2026-03-07"));
    await createInjury(userId, injury("2026-03-05", "2026-03-09"));

    // Mar 4 to Mar 8: the second heals on the 9th.
    expect((await getWeekSummary(userId, today)).injuryDays).toBe(5);
  });

  it("never counts another user's entries", async () => {
    const other = newUserId();
    await createCheckIn(other, night(today));
    await createActivity(other, run(today, 30));

    expect(await getWeekSummary(newUserId(), today)).toEqual(nothing);
  });
});

describe("getSummary", () => {
  it("has the average sleep across all check-ins and the week's totals", async () => {
    const userId = newUserId();
    // 4, 6 and 10 hours over the 3 days checked in average 400 minutes, however far apart.
    await createCheckIn(userId, night("2026-01-05", 4));
    await createCheckIn(userId, night("2026-03-05", 6));
    await createCheckIn(userId, night(today, 10));
    await createActivity(userId, run(today, 30));

    expect(await getSummary(userId, today)).toEqual({
      averageSleep: 400,
      week: { ...nothing, workouts: 1, trainingMinutes: 30 },
    });
  });

  it("has no average sleep with no check-ins", async () => {
    expect(await getSummary(newUserId(), today)).toEqual({
      averageSleep: null,
      week: nothing,
    });
  });
});
