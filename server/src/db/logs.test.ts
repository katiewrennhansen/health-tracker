import { describe, expect, it } from "vitest";
import { newUserId } from "../test/new-user-id.ts";
import { createActivity, deleteActivity } from "./activities.ts";
import { createAlcohol, deleteAlcohol } from "./alcohol.ts";
import { createCheckIn } from "./check-ins.ts";
import { createIllness, deleteIllness } from "./illnesses.ts";
import { createInjury, deleteInjury } from "./injuries.ts";
import { getLogs } from "./logs.ts";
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

describe("getLogs", () => {
  it("returns empty lists for a user with nothing logged", async () => {
    expect(await getLogs(newUserId(), today)).toEqual({
      activities: [],
      checkIns: [],
      alcohol: [],
      illnesses: [],
      injuries: [],
      travel: [],
      averageSleepMinutes: null,
      firstActivityDate: null,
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

    const inputs = await getLogs(newUserId(), today);

    expect(inputs.activities).toEqual([]);
    expect(inputs.alcohol).toEqual([]);
  });

  describe("activities", () => {
    const workout = { type: "run", durationMinutes: 30, effort: 5 } as const;

    it("has the date of the first workout ever, up to today, leaving out deleted ones", async () => {
      const userId = newUserId();
      const deleted = await createActivity(userId, {
        ...workout,
        date: "2025-01-01",
      });
      if (!deleted) throw new Error("workout was not created");
      await deleteActivity(userId, deleted.id);
      // Long before the 35-day window, so it isn't in `activities`, but it starts the baseline.
      await createActivity(userId, { ...workout, date: "2025-06-15" });
      await createActivity(userId, { ...workout, date: today });

      const logs = await getLogs(userId, today);

      expect(logs.firstActivityDate).toBe("2025-06-15");
      expect(logs.activities).toHaveLength(1);
    });

    it("includes workouts from the last 35 days up to today, newest first", async () => {
      const userId = newUserId();
      // 34 days before today is the oldest day in the window; 35 days before is just outside.
      for (const date of ["2026-02-24", "2026-02-25", "2026-03-20", today]) {
        await createActivity(userId, { ...workout, date });
      }
      await createActivity(userId, { ...workout, date: "2026-04-01" });

      const { activities } = await getLogs(userId, today);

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

      const { activities } = await getLogs(userId, today);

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

      const { checkIns } = await getLogs(userId, today);

      expect(checkIns.map((c) => c.date)).toEqual(datesEndingOn(today, 15));
      expect(checkIns[0]).toEqual({
        date: today,
        sleepMinutes: 420,
        soreness: 2,
      });
    });
  });

  describe("alcohol", () => {
    it("includes only drinks from this week (Mar 25 to today)", async () => {
      const userId = newUserId();
      for (const date of [
        "2026-03-24",
        "2026-03-25",
        "2026-03-30",
        today,
        "2026-04-01",
      ]) {
        await createAlcohol(userId, { date, drinks: 2 });
      }

      const { alcohol } = await getLogs(userId, today);

      expect(alcohol.map((a) => a.date).sort()).toEqual([
        "2026-03-25",
        "2026-03-30",
        today,
      ]);
    });

    it("leaves out deleted entries", async () => {
      const userId = newUserId();
      const deleted = await createAlcohol(userId, { date: today, drinks: 4 });
      if (!deleted) throw new Error("alcohol entry was not created");
      await deleteAlcohol(userId, deleted.id);

      const { alcohol } = await getLogs(userId, today);

      expect(alcohol).toEqual([]);
    });
  });

  describe("illnesses", () => {
    const illness = { severity: "moderate", symptoms: ["fever"] } as const;

    it("includes illnesses going on at some point this week, and leaves out ones over before it or not started", async () => {
      const userId = newUserId();
      const ongoing = [
        { startDate: "2026-03-25", endDate: null },
        { startDate: today, endDate: null },
        { startDate: "2026-03-25", endDate: "2026-04-01" },
        // Over today, but ill earlier in the week (Mar 25 to Mar 30).
        { startDate: "2026-03-20", endDate: today },
      ];
      const notOngoing = [
        // The end date is the day it was over, so one ending on the week's first day isn't in it.
        { startDate: "2026-03-10", endDate: "2026-03-25" },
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

      const { illnesses } = await getLogs(userId, today);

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

      const { illnesses } = await getLogs(userId, today);

      expect(illnesses).toEqual([]);
    });
  });

  describe("injuries", () => {
    it("includes injuries healing at some point this week, and leaves out ones healed before it", async () => {
      const userId = newUserId();
      await createInjury(userId, {
        startDate: "2026-03-01",
        endDate: null,
        bodyArea: "ankle",
        severity: 5,
      });
      // Healed today, but still healing earlier in the week.
      await createInjury(userId, {
        startDate: "2026-02-01",
        endDate: today,
        bodyArea: "knee",
        severity: 3,
      });
      // Healed before the week started.
      await createInjury(userId, {
        startDate: "2026-02-01",
        endDate: "2026-03-20",
        bodyArea: "hip",
        severity: 2,
      });

      const { injuries } = await getLogs(userId, today);

      expect(injuries).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ bodyArea: "ankle" }),
          expect.objectContaining({ bodyArea: "knee" }),
        ]),
      );
      expect(injuries).toHaveLength(2);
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

      const { injuries } = await getLogs(userId, today);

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

      const { travel } = await getLogs(userId, today);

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

      const { travel } = await getLogs(userId, today);

      expect(travel).toEqual([]);
    });
  });
});
