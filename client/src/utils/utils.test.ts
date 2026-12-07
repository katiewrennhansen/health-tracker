import { describe, expect, it } from "vitest";
import { dateRangeQuery, parseAsIsoDate } from "@/utils/utils";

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
