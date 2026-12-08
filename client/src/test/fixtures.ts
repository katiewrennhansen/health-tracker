// Test data shared by several test files.
import type { Advice } from "@health-tracker/shared";

/** A full day of advice: Easy, with three limiting factors and a week of training load. */
export const adviceFixture: Advice = {
  date: "2026-11-21",
  readiness: "easy",
  levelNumber: 2,
  headline: "Keep it light today",
  summary:
    "You slept under 8 hours and you had 3 drinks last night. An easy day now sets up a better week.",
  suggestedSession: "20–30 min easy walk, ride or swim, effort 2–3 out of 10",
  hasCheckedInToday: true,
  factors: [
    {
      key: "trainingLoad",
      label: "Training load",
      detail: "1,485 this week · usual 1,060",
      effect: "none",
    },
    {
      key: "sleep",
      label: "Sleep",
      detail: "6.1 h · usual 7.2 h",
      effect: "limits",
      reason: "you slept under 8 hours",
    },
    {
      key: "illness",
      label: "Illness",
      detail: "Mild · since Nov 20",
      effect: "rest",
      reason: "fever or chest symptoms mean rest until they clear",
    },
  ],
  trainingLoad: {
    days: [
      { date: "2026-11-15", load: 270, hasSessions: true },
      { date: "2026-11-16", load: 480, hasSessions: true },
      { date: "2026-11-17", load: 0, hasSessions: false },
      { date: "2026-11-18", load: 120, hasSessions: true },
      { date: "2026-11-19", load: 300, hasSessions: true },
      { date: "2026-11-20", load: 315, hasSessions: true },
      { date: "2026-11-21", load: 0, hasSessions: false },
    ],
    sevenDayTotal: 1485,
    baselineWeeks: 4,
    weeklyAverage: 1060,
    ratio: 1.4,
  },
};
