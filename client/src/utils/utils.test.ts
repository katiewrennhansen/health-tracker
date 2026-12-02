import { describe, expect, it } from "vitest";
import { firstDayOfMonth, lastDayOfMonth, parseAsIsoDate } from "@/utils/utils";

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
