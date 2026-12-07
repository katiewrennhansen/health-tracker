import { describe, expect, it } from "vitest";
import { newUserId } from "../test/new-user-id.ts";
import { createActivity, deleteActivity } from "./activities.ts";
import { createAlcohol } from "./alcohol.ts";
import { createIllness } from "./illnesses.ts";
import { createInjury } from "./injuries.ts";
import { getMonthSummary } from "./summary.ts";
import { createTravel } from "./travel.ts";

/** "Today" for every test: the summary covers 2026-03-01 to here. */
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

describe("getMonthSummary", () => {
  it("is all zeros with nothing logged", async () => {
    expect(await getMonthSummary(newUserId(), today)).toEqual(nothing);
  });

  it("counts this month's workouts, minutes and drinks up to today, leaving out deleted ones", async () => {
    const userId = newUserId();
    await createActivity(userId, run("2026-03-01", 30));
    await createActivity(userId, run(today, 45));
    const deleted = await createActivity(userId, run("2026-03-05", 60));
    if (!deleted) throw new Error("workout was not created");
    await deleteActivity(userId, deleted.id);
    // Last month and after today don't count.
    await createActivity(userId, run("2026-02-28", 90));
    await createActivity(userId, run("2026-03-11", 90));
    await createAlcohol(userId, { date: "2026-03-02", drinks: 2 });
    await createAlcohol(userId, { date: today, drinks: 3 });
    await createAlcohol(userId, { date: "2026-02-27", drinks: 5 });

    expect(await getMonthSummary(userId, today)).toMatchObject({
      workouts: 2,
      trainingMinutes: 75,
      drinks: 5,
    });
  });

  it("counts a trip's day home, but not an illness's or injury's end date", async () => {
    const userId = newUserId();
    await createTravel(userId, trip("2026-03-02", "2026-03-04"));
    await createIllness(userId, illness("2026-03-02", "2026-03-04"));
    await createInjury(userId, injury("2026-03-02", "2026-03-04"));

    expect(await getMonthSummary(userId, today)).toMatchObject({
      travelDays: 3,
      illnessDays: 2,
      injuryDays: 2,
    });
  });

  it("counts only this month's days, up to today, for spans that started earlier or are still going", async () => {
    const userId = newUserId();
    // Started last month: only Mar 1–3 count.
    await createTravel(userId, trip("2026-02-20", "2026-03-03"));
    // Still going: Mar 8–10 count, not the days after today.
    await createIllness(userId, illness("2026-03-08", null));

    expect(await getMonthSummary(userId, today)).toMatchObject({
      travelDays: 3,
      illnessDays: 3,
    });
  });

  it("counts a day once when spans overlap", async () => {
    const userId = newUserId();
    await createInjury(userId, injury("2026-03-01", "2026-03-05"));
    await createInjury(userId, injury("2026-03-03", "2026-03-07"));

    // Mar 1–6: the first heals on the 5th, the second on the 7th.
    expect((await getMonthSummary(userId, today)).injuryDays).toBe(6);
  });

  it("never counts another user's entries", async () => {
    const other = newUserId();
    await createActivity(other, run(today, 30));
    await createTravel(other, trip("2026-03-01", null));

    expect(await getMonthSummary(newUserId(), today)).toEqual(nothing);
  });
});
