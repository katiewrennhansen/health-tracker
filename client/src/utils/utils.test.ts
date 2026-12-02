import { describe, expect, it } from "vitest";
import {
  countDays,
  dateRangeQuery,
  firstDayOfMonth,
  lastDayOfMonth,
  parseAsIsoDate,
} from "@/utils/utils";

describe("parseAsIsoDate", () => {
  it("reads a YYYY-MM-DD date as the same string", () => {
    expect(parseAsIsoDate.parse("2026-10-10")).toBe("2026-10-10");
  });

  it.each(["10/10/26", "2026-13-01", "banana", ""])(
    "reads %j as no date",
    (value) => {
      expect(parseAsIsoDate.parse(value)).toBeNull();
    },
  );

  it("writes the date to the URL unchanged", () => {
    expect(parseAsIsoDate.serialize("2026-10-10")).toBe("2026-10-10");
  });
});

describe("firstDayOfMonth", () => {
  it("returns the 1st of the month as YYYY-MM-DD", () => {
    expect(firstDayOfMonth(new Date(2026, 11, 2))).toBe("2026-12-01");
  });
});

describe("lastDayOfMonth", () => {
  it.each([
    [new Date(2026, 11, 2), "2026-12-31"],
    [new Date(2026, 10, 30), "2026-11-30"],
    [new Date(2028, 1, 10), "2028-02-29"],
    [new Date(2026, 1, 10), "2026-02-28"],
  ])("returns the last day of the month for %s", (date, expected) => {
    expect(lastDayOfMonth(date)).toBe(expected);
  });
});

describe("dateRangeQuery", () => {
  it.each([
    [
      { startDate: "2026-03-01", endDate: "2026-03-31" },
      "?startDate=2026-03-01&endDate=2026-03-31",
    ],
    [{ startDate: "2026-03-01" }, "?startDate=2026-03-01"],
    [{ startDate: null, endDate: "2026-03-31" }, "?endDate=2026-03-31"],
    [{ startDate: "", endDate: "" }, ""],
    [{}, ""],
  ])("turns %o into %j", (range, query) => {
    expect(dateRangeQuery(range)).toBe(query);
  });
});

describe("countDays", () => {
  // Nov 1 to Nov 21: the month so far on Nov 21.
  const from = "2026-11-01";
  const to = "2026-11-21";
  const span = (startDate: string, endDate: string | null) => ({
    startDate,
    endDate,
  });

  it("counts only days from–to, and overlapping entries once", () => {
    // Oct 28 to still going covers Nov 1–21 (21 days); the second adds nothing.
    expect(
      countDays(
        [span("2026-10-28", null), span("2026-11-15", null)],
        from,
        to,
        {
          endDayCounts: false,
        },
      ),
    ).toBe(21);
  });

  it("leaves out the end date for illnesses and injuries (the first day it's over)", () => {
    // Nov 1 to Nov 4: ill on Nov 1, 2 and 3.
    expect(
      countDays([span("2026-11-01", "2026-11-04")], from, to, {
        endDayCounts: false,
      }),
    ).toBe(3);
  });

  it("counts the end date for trips (the day you travel home)", () => {
    // Nov 5 to Nov 10, both ends: 6 days.
    expect(
      countDays([span("2026-11-05", "2026-11-10")], from, to, {
        endDayCounts: true,
      }),
    ).toBe(6);
  });

  it("adds up separate entries", () => {
    expect(
      countDays(
        [span("2026-11-02", "2026-11-04"), span("2026-11-10", "2026-11-11")],
        from,
        to,
        { endDayCounts: true },
      ),
    ).toBe(5);
  });

  it("is 0 with no entries", () => {
    expect(countDays([], from, to, { endDayCounts: false })).toBe(0);
  });
});
