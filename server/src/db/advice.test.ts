import { describe, expect, it } from "vitest";
import { newUserId } from "../test/new-user-id.ts";
import { createActivity, deleteActivity } from "./activities.ts";
import { getReadinessInputs, getSavedAdvice, saveAdvice } from "./advice.ts";
import { createAlcohol, deleteAlcohol } from "./alcohol.ts";
import { createCheckIn } from "./check-ins.ts";
import { createIllness, deleteIllness } from "./illnesses.ts";
import { createInjury, deleteInjury } from "./injuries.ts";
import { createTravel, deleteTravel } from "./travel.ts";

/** "Today" for every test below. */
const today = "2026-03-31";

/** `count` consecutive dates ending on `last`, newest first. */
const datesEndingOn = (last: string, count: number) =>
  Array.from({ length: count }, (_, i) => {
    const day = new Date(`${last}T00:00:00Z`);
    day.setUTCDate(day.getUTCDate() - i);
    return day.toISOString().slice(0, 10);
  });

describe("getReadinessInputs", () => {
  it("returns empty lists for a user with nothing logged", async () => {
    expect(await getReadinessInputs(newUserId(), today)).toEqual({
      activities: [],
      checkIns: [],
      alcohol: [],
      illnesses: [],
      injuries: [],
      travel: [],
      averageSleepMinutes: null,
    });
  });

  it("never includes another user's data", async () => {
    const other = newUserId();
    await createActivity(other, {
      date: today,
      type: "run",
      durationMinutes: 30,
      effort: 5,
    });
    await createAlcohol(other, { date: today, drinks: 3 });

    const inputs = await getReadinessInputs(newUserId(), today);

    expect(inputs.activities).toEqual([]);
    expect(inputs.alcohol).toEqual([]);
  });

  describe("activities", () => {
    const workout = { type: "run", durationMinutes: 30, effort: 5 } as const;

    it("includes workouts from the last 35 days up to today, newest first", async () => {
      const userId = newUserId();
      // 34 days before today is the oldest day in the window; 35 days before is just outside.
      for (const date of ["2026-02-24", "2026-02-25", "2026-03-20", today]) {
        await createActivity(userId, { ...workout, date });
      }
      await createActivity(userId, { ...workout, date: "2026-04-01" });

      const { activities } = await getReadinessInputs(userId, today);

      expect(activities).toEqual([
        { date: today, durationMinutes: 30, effort: 5 },
        { date: "2026-03-20", durationMinutes: 30, effort: 5 },
        { date: "2026-02-25", durationMinutes: 30, effort: 5 },
      ]);
    });

    it("leaves out deleted workouts", async () => {
      const userId = newUserId();
      const deleted = await createActivity(userId, { ...workout, date: today });
      await deleteActivity(userId, deleted.id);

      const { activities } = await getReadinessInputs(userId, today);

      expect(activities).toEqual([]);
    });
  });

  describe("check-ins", () => {
    const ratings = { mood: 3, energy: 3, soreness: 2, stress: 4 };

    it("returns the latest 15 check-ins up to today, newest first", async () => {
      const userId = newUserId();
      for (const date of datesEndingOn(today, 20)) {
        await createCheckIn(userId, { ...ratings, date, sleepMinutes: 420 });
      }
      await createCheckIn(userId, {
        ...ratings,
        date: "2026-04-01",
        sleepMinutes: 420,
      });

      const { checkIns } = await getReadinessInputs(userId, today);

      expect(checkIns.map((c) => c.date)).toEqual(datesEndingOn(today, 15));
      expect(checkIns[0]).toEqual({
        date: today,
        sleepMinutes: 420,
        soreness: 2,
      });
    });
  });

  describe("alcohol", () => {
    it("includes only drinks from yesterday and today", async () => {
      const userId = newUserId();
      for (const date of ["2026-03-29", "2026-03-30", today, "2026-04-01"]) {
        await createAlcohol(userId, { date, drinks: 2 });
      }

      const { alcohol } = await getReadinessInputs(userId, today);

      expect(alcohol.map((a) => a.date).sort()).toEqual(["2026-03-30", today]);
    });

    it("leaves out deleted entries", async () => {
      const userId = newUserId();
      const deleted = await createAlcohol(userId, { date: today, drinks: 4 });
      if (!deleted) throw new Error("alcohol entry was not created");
      await deleteAlcohol(userId, deleted.id);

      const { alcohol } = await getReadinessInputs(userId, today);

      expect(alcohol).toEqual([]);
    });
  });

  describe("illnesses", () => {
    const illness = { severity: "moderate", symptoms: ["fever"] } as const;

    it("includes illnesses still going today and leaves out ones that are over or not started", async () => {
      const userId = newUserId();
      const ongoing = [
        { startDate: "2026-03-25", endDate: null },
        { startDate: today, endDate: null },
        // The end date is the day it was over, so one ending tomorrow is still going today.
        { startDate: "2026-03-25", endDate: "2026-04-01" },
      ];
      const notOngoing = [
        { startDate: "2026-03-20", endDate: today },
        { startDate: "2026-03-01", endDate: "2026-03-05" },
        { startDate: "2026-04-01", endDate: null },
      ];
      for (const dates of [...ongoing, ...notOngoing]) {
        await createIllness(userId, {
          ...illness,
          ...dates,
          symptoms: [...illness.symptoms],
        });
      }

      const { illnesses } = await getReadinessInputs(userId, today);

      expect(illnesses).toHaveLength(ongoing.length);
      expect(illnesses).toEqual(
        expect.arrayContaining(
          ongoing.map((dates) => ({
            ...dates,
            severity: "moderate",
            symptoms: ["fever"],
          })),
        ),
      );
    });

    it("leaves out deleted illnesses", async () => {
      const userId = newUserId();
      const deleted = await createIllness(userId, {
        ...illness,
        symptoms: [...illness.symptoms],
        startDate: "2026-03-25",
        endDate: null,
      });
      if (!deleted) throw new Error("illness was not created");
      await deleteIllness(userId, deleted.id);

      const { illnesses } = await getReadinessInputs(userId, today);

      expect(illnesses).toEqual([]);
    });
  });

  describe("injuries", () => {
    it("includes injuries still healing today and leaves out healed ones", async () => {
      const userId = newUserId();
      await createInjury(userId, {
        startDate: "2026-03-01",
        endDate: null,
        bodyArea: "ankle",
        severity: 5,
      });
      await createInjury(userId, {
        startDate: "2026-02-01",
        endDate: today,
        bodyArea: "knee",
        severity: 3,
      });

      const { injuries } = await getReadinessInputs(userId, today);

      expect(injuries).toEqual([
        {
          startDate: "2026-03-01",
          endDate: null,
          bodyArea: "ankle",
          severity: 5,
        },
      ]);
    });

    it("leaves out deleted injuries", async () => {
      const userId = newUserId();
      const deleted = await createInjury(userId, {
        startDate: "2026-03-01",
        endDate: null,
        bodyArea: "ankle",
        severity: 5,
      });
      if (!deleted) throw new Error("injury was not created");
      await deleteInjury(userId, deleted.id);

      const { injuries } = await getReadinessInputs(userId, today);

      expect(injuries).toEqual([]);
    });
  });

  describe("travel", () => {
    const trip = {
      endDate: null,
      destination: "Somewhere",
      altitudeM: null,
      timeZoneShift: null,
      notes: null,
    };

    it("returns up to 10 trips that have started, newest first", async () => {
      const userId = newUserId();
      const started = datesEndingOn(today, 12);
      for (const startDate of started) {
        await createTravel(userId, { ...trip, startDate });
      }
      await createTravel(userId, { ...trip, startDate: "2026-04-01" });

      const { travel } = await getReadinessInputs(userId, today);

      expect(travel.map((t) => t.startDate)).toEqual(started.slice(0, 10));
      expect(travel[0]).toEqual({
        startDate: today,
        endDate: null,
        destination: "Somewhere",
        altitudeM: null,
        timeZoneShift: null,
      });
    });

    it("leaves out deleted trips", async () => {
      const userId = newUserId();
      const deleted = await createTravel(userId, { ...trip, startDate: today });
      if (!deleted) throw new Error("trip was not created");
      await deleteTravel(userId, deleted.id);

      const { travel } = await getReadinessInputs(userId, today);

      expect(travel).toEqual([]);
    });
  });
});

describe("saved advice", () => {
  const wording = {
    signalsHash: "abc",
    source: "llm",
    headline: "Good to go",
    summary: "Nothing is holding you back.",
    suggestedSession: "45 min run, effort 7 out of 10",
  } as const;

  it("returns null when nothing is saved for the day", async () => {
    expect(await getSavedAdvice(newUserId(), today)).toBeNull();
  });

  it("saves one row per user per day, replacing earlier wording for that day", async () => {
    const userId = newUserId();
    await saveAdvice(userId, today, wording);
    await saveAdvice(userId, today, {
      ...wording,
      signalsHash: "def",
      source: "rules",
    });

    expect(await getSavedAdvice(userId, today)).toEqual({
      ...wording,
      signalsHash: "def",
      source: "rules",
      updatedAt: expect.any(Date) as Date,
    });
    expect(await getSavedAdvice(userId, "2026-03-30")).toBeNull();
  });

  it("never returns another user's advice", async () => {
    await saveAdvice(newUserId(), today, wording);

    expect(await getSavedAdvice(newUserId(), today)).toBeNull();
  });
});
