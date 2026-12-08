import { describe, expect, it } from "vitest";
import type { UserLogs } from "../logs.ts";
import { assessReadiness } from "./readiness.ts";

const today = "2026-03-10";

const noLogs: UserLogs = {
  activities: [],
  checkIns: [],
  alcohol: [],
  illnesses: [],
  injuries: [],
  travel: [],
  averageSleepMinutes: null,
  firstActivityDate: null,
};

/** Today's advice with one illness that started today. */
const adviceWhenIll = (
  severity: "mild" | "moderate" | "severe",
  symptoms: ("fever" | "cough" | "sore_throat" | "headache")[],
) =>
  assessReadiness(
    {
      ...noLogs,
      illnesses: [{ startDate: today, endDate: null, severity, symptoms }],
    },
    today,
  );

describe("illness", () => {
  it.each(["mild", "moderate"] as const)(
    "allows a light walk but no heavy exercise with a %s illness",
    (severity) => {
      const advice = adviceWhenIll(severity, ["sore_throat"]);

      // Easy, not moderate: an illness caps the day however little else is logged.
      expect(advice.readiness).toBe("easy");
      expect(advice.suggestedSession).toBe(
        "Light walk at most: 20–30 min, effort 1–2 out of 10. No heavy exercise.",
      );
    },
  );

  it.each([
    ["a fever", "mild", ["fever"]],
    ["chest symptoms", "mild", ["cough"]],
    ["a severe illness", "severe", ["headache"]],
  ] as const)(
    "still means rest and no training with %s",
    (_case, severity, symptoms) => {
      const advice = adviceWhenIll(severity, [...symptoms]);

      expect(advice.readiness).toBe("rest");
      expect(advice.suggestedSession).toBe(
        "No training today. Rest and recover.",
      );
    },
  );

  it("is go with nothing logged", () => {
    expect(assessReadiness(noLogs, today).readiness).toBe("go");
  });
});
