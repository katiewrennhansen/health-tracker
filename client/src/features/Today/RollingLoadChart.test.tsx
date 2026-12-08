import type { RollingLoad, Summary } from "@health-tracker/shared";
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RollingLoadChart } from "@/features/Today/RollingLoadChart";

const query = vi.hoisted(() => ({
  data: undefined as Summary | undefined,
  isPending: false,
}));
vi.mock("@/queries/useSummary", () => ({ useSummary: () => query }));

/** 28 days ending Mar 31 (a Tuesday) with these totals, oldest first. */
const daysWith = (totals: number[]): RollingLoad["days"] =>
  totals.map((total, index) => ({
    date: `2026-03-${String(index + 4).padStart(2, "0")}`,
    total,
  }));

const summaryWith = (rollingLoad: RollingLoad): Summary => ({
  averageSleep: null,
  week: {
    workouts: 0,
    trainingMinutes: 0,
    drinks: 0,
    travelDays: 0,
    illnessDays: 0,
    injuryDays: 0,
  },
  rollingLoad,
});

// Range 800–1,300 (a weekly average of 1,000); the last 5 days are above it.
const aboveSinceFriday: RollingLoad = {
  days: daysWith([
    ...Array<number>(23).fill(1000),
    1400,
    1500,
    1600,
    1700,
    1785,
  ]),
  range: { low: 800, high: 1300 },
  ratio: 1.785,
};

beforeEach(() => {
  // Recharts sizes its chart with ResizeObserver, which jsdom doesn't have.
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  query.data = summaryWith(aboveSinceFriday);
  query.isPending = false;
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("RollingLoadChart", () => {
  it("is titled, with what the chart shows", () => {
    render(<RollingLoadChart />);

    expect(
      screen.getByRole("heading", { name: "Training load" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Rolling 7-day total over the last 4 weeks"),
    ).toBeInTheDocument();
  });

  it("says since when today has been above the range, with today's ratio", () => {
    render(<RollingLoadChart />);

    // Mar 27 is the first of the run of days above 1,300.
    expect(
      screen.getByText("Above your range since Friday"),
    ).toBeInTheDocument();
    expect(screen.getByText("1.8× usual")).toBeInTheDocument();
  });

  it("says when today is within the range", () => {
    query.data = summaryWith({
      ...aboveSinceFriday,
      days: daysWith(Array<number>(28).fill(1000)),
      ratio: 1,
    });
    render(<RollingLoadChart />);

    expect(screen.getByText("Within your healthy range")).toBeInTheDocument();
  });

  it("explains the range from the 4-week weekly average", () => {
    render(<RollingLoadChart />);

    expect(
      screen.getByText(
        "Load = minutes × effort for each workout. Your healthy range is 0.8–1.3× your 4-week weekly average (1,000).",
      ),
    ).toBeInTheDocument();
  });

  it("leaves out the range and status while the baseline builds", () => {
    query.data = summaryWith({
      days: daysWith(Array<number>(28).fill(0)),
      range: null,
      ratio: null,
    });
    render(<RollingLoadChart />);

    expect(screen.queryByText(/usual$/)).not.toBeInTheDocument();
    expect(
      screen.getByText(
        /Your healthy range appears after 2 full weeks of logging workouts/,
      ),
    ).toBeInTheDocument();
  });

  it("gives screen readers every day's 7-day total in a table", () => {
    render(<RollingLoadChart />);

    const table = screen.getByRole("table", {
      name: "Rolling 7-day training load for the last 4 weeks",
    });
    // A header row plus 28 days.
    expect(table.querySelectorAll("tr")).toHaveLength(29);
    expect(screen.getByRole("cell", { name: "1,785" })).toBeInTheDocument();
  });

  it("shows a loading skeleton until the summary has loaded", () => {
    query.data = undefined;
    query.isPending = true;
    render(<RollingLoadChart />);

    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
  });

  it("says when the summary couldn't load", () => {
    query.data = undefined;
    render(<RollingLoadChart />);

    expect(
      screen.getByText(/Unable to load your training load trend/),
    ).toBeInTheDocument();
  });
});
