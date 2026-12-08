import { describe, expect, it } from "vitest";
import { loadSummary, rollingLoad } from "./trainingLoad.ts";

const today = "2026-03-31";

/** A workout with load = minutes × effort. */
const workout = (date: string, durationMinutes: number, effort = 5) => ({
  date,
  durationMinutes,
  effort,
});

describe("rollingLoad", () => {
  it("has a 7-day total for each of the last 28 days, oldest first", () => {
    const result = rollingLoad([workout(today, 60)], today, today);

    expect(result.days).toHaveLength(28);
    expect(result.days[0]?.date).toBe("2026-03-04");
    expect(result.days.at(-1)).toEqual({ date: today, total: 300 });
  });

  it("totals each day's 7 days, so a workout counts for the week after it", () => {
    // Load 100 on Mar 20: in the totals for Mar 20 to Mar 26, then drops out.
    const { days } = rollingLoad(
      [workout("2026-03-20", 20)],
      today,
      "2026-03-20",
    );
    const totalOn = (date: string) => days.find((d) => d.date === date)?.total;

    expect(totalOn("2026-03-19")).toBe(0);
    expect(totalOn("2026-03-20")).toBe(100);
    expect(totalOn("2026-03-26")).toBe(100);
    expect(totalOn("2026-03-27")).toBe(0);
  });

  it("gives the healthy range as 0.8–1.3× the previous 4 weeks' weekly average, and today's ratio", () => {
    // 4 earlier weeks of load 1,000 each (one 200-minute effort-5 workout a week).
    const earlier = [
      "2026-03-01",
      "2026-03-08",
      "2026-03-15",
      "2026-03-22",
    ].map((date) => workout(date, 200));
    // This week: 1,500.
    const result = rollingLoad(
      [...earlier, workout(today, 300)],
      today,
      "2026-03-01",
    );

    expect(result.range).toEqual({ low: 800, high: 1300 });
    expect(result.ratio).toBe(1.5);
  });

  it("has no range or ratio with no earlier load", () => {
    const result = rollingLoad([workout(today, 60)], today, today);

    expect(result.range).toBeNull();
    expect(result.ratio).toBeNull();
  });
});

describe("loadSummary for someone new", () => {
  // Someone who has trained 2,000 a week for years, logging from Mar 3 (a 400-minute,
  // effort-5 workout every 7 days).
  const weekly = (dates: string[]) => dates.map((date) => workout(date, 400));

  it("has no usual week until there are 2 full weeks before this one", () => {
    // Today Mar 17: this week is Mar 11 to 17, with only Mar 3 to 10 before it (1 full week).
    const summary = loadSummary(
      weekly(["2026-03-03", "2026-03-10", "2026-03-17"]),
      "2026-03-17",
      "2026-03-03",
    );

    expect(summary).toEqual({
      sevenDayTotal: 2000,
      baselineWeeks: 1,
      weeklyAverage: null,
      ratio: null,
    });
  });

  it("averages over only the weeks since they started, not 4, so a heavy trainer isn't flagged", () => {
    // Today Mar 23: this week is Mar 17 to 23, with 2 full weeks (Mar 3 to 16) before it. Dividing
    // by 4 would make the usual 1,000 and the ratio 2.0.
    const summary = loadSummary(
      weekly(["2026-03-03", "2026-03-10", "2026-03-17"]),
      "2026-03-23",
      "2026-03-03",
    );

    expect(summary).toEqual({
      sevenDayTotal: 2000,
      baselineWeeks: 2,
      weeklyAverage: 2000,
      ratio: 1,
    });
  });

  it("averages over at most 4 weeks", () => {
    const summary = loadSummary(
      weekly(["2026-03-01", "2026-03-08", "2026-03-15", "2026-03-22", today]),
      today,
      "2025-06-01",
    );

    expect(summary.baselineWeeks).toBe(4);
  });

  it("has no baseline with no workouts logged", () => {
    expect(loadSummary([], today, null)).toEqual({
      sevenDayTotal: 0,
      baselineWeeks: 0,
      weeklyAverage: null,
      ratio: null,
    });
  });
});
