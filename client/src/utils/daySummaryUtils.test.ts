import { describe, expect, it } from "vitest";
import { dayOf, formatDuration } from "./daySummaryUtils";

describe("dayOf", () => {
  it("counts the start day as day 1", () => {
    expect(dayOf("2026-11-21", "2026-11-21")).toBe(1);
    expect(dayOf("2026-11-19", "2026-11-21")).toBe(3);
  });

  it("counts calendar days across a month end", () => {
    expect(dayOf("2026-10-30", "2026-11-02")).toBe(4);
  });
});

describe("formatDuration", () => {
  it.each([
    [930, "15 h 30 m"],
    [60, "1 h 0 m"],
    [45, "45 m"],
    [0, "0 m"],
  ])("formats %i minutes as %s", (minutes, text) => {
    expect(formatDuration(minutes)).toBe(text);
  });
});
