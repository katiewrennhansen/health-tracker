import type {
  Activity,
  Alcohol,
  CheckIn,
  Illness,
  Injury,
  Travel,
} from "@health-tracker/shared";
import { format, subDays } from "date-fns";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type * as ReactRouter from "react-router";
import { DaySummaryCard } from "@/features/Today/DaySummaryCard";
import { today } from "@/utils/utils";

// Each list comes from a query hook; tests set what they return.
const data = vi.hoisted(() => ({
  checkIn: undefined as CheckIn | undefined,
  activities: [] as Activity[],
  alcohol: [] as Alcohol[],
  injuries: [] as Injury[],
  illnesses: [] as Illness[],
  travel: [] as Travel[],
  activitiesError: null as Error | null,
  checkInsPending: false,
  navigate: vi.fn(),
}));
vi.mock("@/queries/useCheckIns", () => ({
  useCheckIns: () => ({
    todayCheckIn: data.checkIn,
    isPending: data.checkInsPending,
  }),
}));
vi.mock("@/queries/useActivities", () => ({
  useActivities: () =>
    data.activitiesError
      ? { data: undefined, error: data.activitiesError }
      : { data: data.activities },
}));
vi.mock("@/queries/useAlcohol", () => ({
  useAlcohol: () => ({ data: data.alcohol }),
}));
vi.mock("@/queries/useInjuries", () => ({
  useInjuries: () => ({ data: data.injuries }),
}));
vi.mock("@/queries/useIllnesses", () => ({
  useIllnesses: () => ({ data: data.illnesses }),
}));
vi.mock("@/queries/useTravel", () => ({
  useTravel: () => ({ data: data.travel }),
}));
vi.mock("react-router", async (importOriginal) => ({
  ...(await importOriginal<typeof ReactRouter>()),
  useNavigate: () => data.navigate,
}));
// The edit modals are tested with their forms; here a stand-in shows which one opened.
vi.mock("@/components/ActivityModal", () => ({
  ActivityModal: ({ activity }: { activity: Activity }) => (
    <div role="dialog">Editing workout {activity.id}</div>
  ),
}));
vi.mock("@/components/InjuryModal", () => ({
  InjuryModal: ({ injury }: { injury: Injury }) => (
    <div role="dialog">Editing injury {injury.id}</div>
  ),
}));

const stamps = {
  createdAt: "2026-11-01T00:00:00Z",
  updatedAt: "2026-11-01T00:00:00Z",
};

/** The date `days` days before today, so "Day N" lines come out the same whenever tests run. */
const daysAgo = (days: number) =>
  format(subDays(new Date(), days), "yyyy-MM-dd");

/** The title and detail lines shown for each of today's entries, top to bottom. */
const entryLines = () =>
  screen
    .getAllByRole("listitem")
    .map((item) => item.querySelectorAll("span:not([class*='size-'])"))
    .map((spans) => [...spans].map((span) => span.textContent));

beforeEach(() => {
  data.activitiesError = null;
  data.checkInsPending = false;
  data.checkIn = undefined;
  data.activities = [];
  data.alcohol = [];
  data.injuries = [];
  data.illnesses = [];
  data.travel = [];
  data.navigate.mockReset();
});

describe("DaySummaryCard", () => {
  it("says when today's entries couldn't load, instead of showing nothing logged", () => {
    data.activitiesError = new Error("500");
    render(<DaySummaryCard />);

    expect(
      screen.getByText(
        "Unable to load today's entries. Refresh the page to try again.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Nothing logged for today yet."),
    ).not.toBeInTheDocument();
  });

  it("shows a loading skeleton until all of today's entries have loaded", () => {
    data.checkInsPending = true;
    render(<DaySummaryCard />);

    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
    expect(screen.queryByText("Not done yet today")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Add to this day" }),
    ).not.toBeInTheDocument();
  });

  it("summarises this morning's check-in, or says it isn't done", () => {
    const { unmount } = render(<DaySummaryCard />);
    expect(screen.getByText("Not done yet today")).toBeInTheDocument();
    unmount();

    data.checkIn = {
      id: "c1",
      date: today(),
      sleepMinutes: 414,
      soreness: 3,
      stress: 1,
      mood: 4,
      energy: 4,
      ...stamps,
    };
    render(<DaySummaryCard />);
    expect(
      screen.getByText("6.9 h Sleep · Soreness 3 · Stress 1 · Energy 4"),
    ).toBeInTheDocument();
  });

  it("lists today's entries, or says there are none", () => {
    const { unmount } = render(<DaySummaryCard />);
    expect(
      screen.getByText("Nothing logged for today yet."),
    ).toBeInTheDocument();
    unmount();

    data.activities = [
      {
        id: "w1",
        date: today(),
        type: "ride",
        durationMinutes: 90,
        effort: 6,
        ...stamps,
      },
    ];
    data.alcohol = [{ id: "d1", date: today(), drinks: 2, ...stamps }];
    render(<DaySummaryCard />);

    expect(screen.getByText("Ride · 90 min")).toBeInTheDocument();
    expect(screen.getByText("2 drinks")).toBeInTheDocument();
  });

  it("words each kind of entry, in order: workouts, drinks, travel, illness, injury", () => {
    data.activities = [
      {
        id: "w1",
        date: today(),
        type: "ride",
        durationMinutes: 90,
        effort: 6,
        ...stamps,
      },
    ];
    data.alcohol = [{ id: "d1", date: today(), drinks: 2, ...stamps }];
    data.travel = [
      {
        id: "t1",
        startDate: daysAgo(2),
        endDate: null,
        destination: "Denver",
        altitudeM: 1600,
        timeZoneShift: null,
        notes: null,
        ...stamps,
      },
    ];
    data.illnesses = [
      {
        id: "s1",
        startDate: daysAgo(1),
        endDate: null,
        severity: "mild",
        symptoms: ["cough"],
        ...stamps,
      },
    ];
    data.injuries = [
      {
        id: "i1",
        startDate: daysAgo(5),
        endDate: null,
        bodyArea: "knee",
        severity: 3,
        ...stamps,
      },
    ];
    render(<DaySummaryCard />);

    expect(entryLines()).toEqual([
      ["Ride · 90 min", "Effort 6 · load 540"],
      ["2 drinks", "Logged for this day"],
      ["Denver", "Day 3 of trip · 1,600 m"],
      ["Illness · Mild", "Day 2 · ongoing"],
      ["Knee injury · severity 3/10", "Day 6 · ongoing"],
    ]);
  });

  it("says 1 drink, not 1 drinks, and leaves out a trip's unknown altitude", () => {
    data.alcohol = [{ id: "d1", date: today(), drinks: 1, ...stamps }];
    data.travel = [
      {
        id: "t1",
        startDate: today(),
        endDate: null,
        destination: "Lisbon",
        altitudeM: null,
        timeZoneShift: null,
        notes: null,
        ...stamps,
      },
    ];
    render(<DaySummaryCard />);

    expect(screen.getByText("1 drink")).toBeInTheDocument();
    expect(screen.getByText("Day 1 of trip")).toBeInTheDocument();
  });

  it("opens the matching edit modal from an entry's Edit button", async () => {
    data.activities = [
      {
        id: "w1",
        date: today(),
        type: "run",
        durationMinutes: 30,
        effort: 4,
        ...stamps,
      },
    ];
    data.injuries = [
      {
        id: "i1",
        startDate: today(),
        endDate: null,
        bodyArea: "knee",
        severity: 3,
        ...stamps,
      },
    ];
    render(<DaySummaryCard />);

    await userEvent.click(
      screen.getByRole("button", { name: "Edit Run · 30 min" }),
    );
    expect(screen.getByRole("dialog")).toHaveTextContent("Editing workout w1");
  });

  it("goes to the Log page from Add to this day", async () => {
    render(<DaySummaryCard />);
    await userEvent.click(
      screen.getByRole("button", { name: /add to this day/i }),
    );
    expect(data.navigate).toHaveBeenCalledWith("/log");
  });
});
