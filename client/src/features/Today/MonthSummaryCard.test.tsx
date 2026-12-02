import type { Activity, Alcohol } from "@health-tracker/shared";
import { render, screen } from "@testing-library/react";
import { format } from "date-fns";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MonthSummaryCard } from "@/features/Today/MonthSummaryCard";
import { firstDayOfMonth, lastDayOfMonth, today } from "@/utils/utils";

const data = vi.hoisted(() => ({
  activities: [] as Activity[],
  alcohol: [] as Alcohol[],
}));
const useActivities = vi.hoisted(() => vi.fn());
vi.mock("@/queries/useActivities", () => ({ useActivities }));
vi.mock("@/queries/useAlcohol", () => ({
  useAlcohol: () => ({ data: data.alcohol }),
}));
vi.mock("@/queries/useIllnesses", () => ({
  useIllnesses: () => ({ data: [] }),
}));
vi.mock("@/queries/useInjuries", () => ({ useInjuries: () => ({ data: [] }) }));
vi.mock("@/queries/useTravel", () => ({ useTravel: () => ({ data: [] }) }));

const stamps = {
  createdAt: "2026-11-01T00:00:00Z",
  updatedAt: "2026-11-01T00:00:00Z",
};

/** The value shown under a stat's label. */
const statValue = (label: string) =>
  screen.getByText(label).nextElementSibling?.textContent;

beforeEach(() => {
  useActivities.mockImplementation(() => ({ data: data.activities }));
  data.activities = [];
  data.alcohol = [];
});

describe("MonthSummaryCard", () => {
  it("is titled with the current month", () => {
    render(<MonthSummaryCard />);
    expect(
      screen.getByRole("heading", {
        name: `${format(new Date(), "MMMM")} so far`,
      }),
    ).toBeInTheDocument();
  });

  it("shows the month's totals", () => {
    // Logged today, so always within the current month.
    data.activities = [
      {
        id: "w1",
        date: today(),
        type: "ride",
        durationMinutes: 60,
        effort: 6,
        ...stamps,
      },
      {
        id: "w2",
        date: today(),
        type: "run",
        durationMinutes: 30,
        effort: 5,
        ...stamps,
      },
    ];
    data.alcohol = [{ id: "d1", date: today(), drinks: 3, ...stamps }];
    render(<MonthSummaryCard />);

    expect(statValue("Workouts")).toBe("2");
    expect(statValue("Time training")).toBe("1 h 30 m");
    expect(statValue("Drinks")).toBe("3");
    expect(statValue("Days ill")).toBe("0");
  });

  it("asks for this month's activities", () => {
    render(<MonthSummaryCard />);

    expect(useActivities).toHaveBeenCalledWith({
      startDate: firstDayOfMonth(),
      endDate: lastDayOfMonth(),
    });
  });

  it("counts every workout the month's query returns", () => {
    // The server filters by month, so the card totals whatever comes back.
    data.activities = [
      {
        id: "w1",
        date: firstDayOfMonth(),
        type: "swim",
        durationMinutes: 45,
        effort: 4,
        ...stamps,
      },
      {
        id: "w2",
        date: lastDayOfMonth(),
        type: "lift",
        durationMinutes: 75,
        effort: 7,
        ...stamps,
      },
    ];
    render(<MonthSummaryCard />);

    expect(statValue("Workouts")).toBe("2");
    expect(statValue("Time training")).toBe("2 h 0 m");
  });
});
