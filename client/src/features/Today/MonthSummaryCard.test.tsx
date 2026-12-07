import type { MonthSummary } from "@health-tracker/shared";
import { render, screen } from "@testing-library/react";
import { format } from "date-fns";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MonthSummaryCard } from "@/features/Today/MonthSummaryCard";

// The totals come from the server (tested there); here only what the card shows.
const query = vi.hoisted(() => ({
  data: undefined as MonthSummary | undefined,
  isPending: false,
}));
vi.mock("@/queries/useMonthSummary", () => ({
  useMonthSummary: () => query,
}));

const totals: MonthSummary = {
  workouts: 2,
  trainingMinutes: 90,
  drinks: 3,
  travelDays: 4,
  injuryDays: 5,
  illnessDays: 0,
};

/** The value shown under a stat's label. */
const statValue = (label: string) =>
  screen.getByText(label).nextElementSibling?.textContent;

beforeEach(() => {
  query.data = totals;
  query.isPending = false;
});

describe("MonthSummaryCard", () => {
  it("is titled with the current month", () => {
    render(<MonthSummaryCard />);

    expect(
      screen.getByText(`${format(new Date(), "MMMM")} so far`),
    ).toBeInTheDocument();
  });

  it("shows the month's totals, with training time in hours and minutes", () => {
    render(<MonthSummaryCard />);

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
    render(<MonthSummaryCard />);

    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
    expect(screen.queryByText("Workouts")).not.toBeInTheDocument();
  });

  it("says when the totals couldn't load, instead of showing zeros", () => {
    query.data = undefined;
    render(<MonthSummaryCard />);

    expect(
      screen.getByText(
        "Unable to load this month's totals. Refresh the page to try again.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("Workouts")).not.toBeInTheDocument();
  });
});
