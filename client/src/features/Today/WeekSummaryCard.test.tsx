import type { Summary } from "@health-tracker/shared";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { WeekSummaryCard } from "@/features/Today/WeekSummaryCard";

// The totals come from the server (tested there); here only what the card shows.
const query = vi.hoisted(() => ({
  data: undefined as Summary | undefined,
  isPending: false,
}));
vi.mock("@/queries/useSummary", () => ({ useSummary: () => query }));

const summary: Summary = {
  averageSleep: 480,
  week: {
    workouts: 2,
    trainingMinutes: 90,
    drinks: 3,
    travelDays: 4,
    illnessDays: 0,
    injuryDays: 5,
  },
  rollingLoad: { days: [], range: null, ratio: null },
};

/** The value shown under a stat's label. */
const statValue = (label: string) =>
  screen.getByText(label).nextElementSibling?.textContent;

beforeEach(() => {
  query.data = summary;
  query.isPending = false;
});

describe("WeekSummaryCard", () => {
  it("is titled Week so far", () => {
    render(<WeekSummaryCard />);

    expect(screen.getByText("Week so far")).toBeInTheDocument();
  });

  it("shows the week's totals, with training time in hours and minutes", () => {
    render(<WeekSummaryCard />);

    expect(statValue("Workouts")).toBe("2");
    expect(statValue("Time training")).toBe("1 h 30 m");
    expect(statValue("Days travelling")).toBe("4");
    expect(statValue("Drinks")).toBe("3");
    expect(statValue("Days injured")).toBe("5");
    expect(statValue("Days ill")).toBe("0");
  });

  it("shows a loading skeleton until the totals have loaded", () => {
    query.data = undefined;
    query.isPending = true;
    render(<WeekSummaryCard />);

    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
    expect(screen.queryByText("Workouts")).not.toBeInTheDocument();
  });

  it("says when the totals couldn't load, instead of showing zeros", () => {
    query.data = undefined;
    render(<WeekSummaryCard />);

    expect(
      screen.getByText(
        "Unable to load this week's totals. Refresh the page to try again.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("Workouts")).not.toBeInTheDocument();
  });
});
