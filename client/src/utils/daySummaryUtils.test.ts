import { describe, expect, it } from "vitest";
import { formatDuration } from "./daySummaryUtils";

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
