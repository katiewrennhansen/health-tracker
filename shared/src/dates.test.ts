import { describe, expect, it } from "vitest";
import {
  datesFrom,
  dayOf,
  daysBefore,
  daysCovered,
  isGoingOn,
  weekEnding,
} from "./dates.ts";

describe("daysBefore", () => {
  it("counts back calendar days, across month and year ends", () => {
    expect(daysBefore("2026-03-10", 1)).toBe("2026-03-09");
    expect(daysBefore("2026-03-01", 1)).toBe("2026-02-28");
    expect(daysBefore("2026-01-03", 5)).toBe("2025-12-29");
  });

  it("counts forward with a negative number", () => {
    expect(daysBefore("2026-02-28", -1)).toBe("2026-03-01");
  });
});

describe("datesFrom", () => {
  it("lists every date from one to the other, both included, oldest first", () => {
    expect(datesFrom("2026-02-27", "2026-03-02")).toEqual([
      "2026-02-27",
      "2026-02-28",
      "2026-03-01",
      "2026-03-02",
    ]);
  });

  it("is empty when the range is backwards", () => {
    expect(datesFrom("2026-03-02", "2026-03-01")).toEqual([]);
  });
});

describe("weekEnding", () => {
  it("is today and the 6 days before it", () => {
    expect(weekEnding("2026-03-10")).toEqual({
      from: "2026-03-04",
      to: "2026-03-10",
    });
  });
});

describe("dayOf", () => {
  it("counts the start day as day 1", () => {
    expect(dayOf("2026-03-10", "2026-03-10")).toBe(1);
    expect(dayOf("2026-02-27", "2026-03-02")).toBe(4);
  });
});

describe("isGoingOn", () => {
  const span = { startDate: "2026-03-05", endDate: "2026-03-08" };

  it("is going on from the start day", () => {
    expect(isGoingOn(span, "2026-03-04", { endDayCounts: true })).toBe(false);
    expect(isGoingOn(span, "2026-03-05", { endDayCounts: true })).toBe(true);
  });

  it("includes the end day for a trip but not for an illness or injury", () => {
    expect(isGoingOn(span, "2026-03-08", { endDayCounts: true })).toBe(true);
    expect(isGoingOn(span, "2026-03-08", { endDayCounts: false })).toBe(false);
  });

  it("goes on with no end date", () => {
    expect(
      isGoingOn({ startDate: "2026-03-05", endDate: null }, "2027-01-01", {
        endDayCounts: false,
      }),
    ).toBe(true);
  });
});

describe("daysCovered", () => {
  it("counts each day once, only within the range", () => {
    const spans = [
      { startDate: "2026-03-01", endDate: "2026-03-05" },
      { startDate: "2026-03-03", endDate: "2026-03-07" },
    ];

    // Mar 4 to Mar 6 (the second ends on the 7th, which doesn't count).
    expect(
      daysCovered(spans, "2026-03-04", "2026-03-10", { endDayCounts: false }),
    ).toBe(3);
  });
});
