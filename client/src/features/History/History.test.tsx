import type { Activity, Injury } from "@health-tracker/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { withNuqsTestingAdapter } from "nuqs/adapters/testing";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { History } from "@/features/History/History";

type QueryState<T> = { data?: T[]; isPending: boolean; error: Error | null };
const loaded = <T,>(data: T[]): QueryState<T> => ({
  data,
  isPending: false,
  error: null,
});

// Each list comes from a query hook; tests set what they return.
const queries = vi.hoisted(() => ({
  activities: undefined as unknown as QueryState<Activity>,
  injuries: undefined as unknown as QueryState<Injury>,
}));
const useActivities = vi.hoisted(() => vi.fn());
vi.mock("@/queries/useActivities", () => ({ useActivities }));
vi.mock("@/queries/useInjuries", () => ({
  useInjuries: () => queries.injuries,
}));
vi.mock("@/queries/useAlcohol", () => ({ useAlcohol: () => loaded([]) }));
vi.mock("@/queries/useIllnesses", () => ({ useIllnesses: () => loaded([]) }));
vi.mock("@/queries/useTravel", () => ({ useTravel: () => loaded([]) }));

// The tables and modals have their own tests; stand-ins show which one is on screen.
vi.mock("@/features/History/ActivitiesTable", () => ({
  ActivitiesTable: ({
    activities,
    handleOpenActivityModal,
  }: {
    activities: Activity[];
    handleOpenActivityModal: (a: Activity) => void;
  }) => (
    <div>
      Workouts table ({activities.length})
      {activities.map((a) => (
        <button key={a.id} onClick={() => handleOpenActivityModal(a)}>
          Edit {a.id}
        </button>
      ))}
    </div>
  ),
}));
vi.mock("@/features/History/AlcoholTable", () => ({
  AlcoholTable: () => <div>Alcohol table</div>,
}));
vi.mock("@/features/History/IllnessesTable", () => ({
  IllnessesTable: () => <div>Illnesses table</div>,
}));
vi.mock("@/features/History/InjuriesTable", () => ({
  InjuriesTable: ({
    injuries,
    onEdit,
  }: {
    injuries: Injury[];
    onEdit: (i: Injury) => void;
  }) => (
    <div>
      Injuries table ({injuries.length})
      {injuries.map((i) => (
        <button key={i.id} onClick={() => onEdit(i)}>
          Edit {i.id}
        </button>
      ))}
    </div>
  ),
}));
vi.mock("@/features/History/TripsTable", () => ({
  TripsTable: () => <div>Trips table</div>,
}));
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
const run: Activity = {
  id: "w1",
  date: "2026-11-20",
  type: "run",
  durationMinutes: 30,
  effort: 5,
  ...stamps,
};
const knee: Injury = {
  id: "i1",
  startDate: "2026-11-16",
  endDate: null,
  bodyArea: "knee",
  severity: 3,
  ...stamps,
};

/** Renders the page with `searchParams` as the URL's query string. */
const renderHistory = (searchParams = "") =>
  render(<History />, { wrapper: withNuqsTestingAdapter({ searchParams }) });

beforeEach(() => {
  queries.activities = loaded([run]);
  useActivities.mockImplementation(() => queries.activities);
  queries.injuries = loaded([knee]);
});

describe("History", () => {
  it("opens on the workouts table", () => {
    renderHistory();

    expect(screen.getByRole("heading", { name: "History" })).toBeVisible();
    expect(screen.getByText("Workouts table (1)")).toBeInTheDocument();
  });

  it("loads workouts for the date range in the URL", () => {
    renderHistory("?startDate=2026-03-01&endDate=2026-03-31");

    expect(useActivities).toHaveBeenLastCalledWith({
      startDate: "2026-03-01",
      endDate: "2026-03-31",
    });
  });

  it("loads every workout when the URL has no dates", () => {
    renderHistory();

    expect(useActivities).toHaveBeenLastCalledWith({
      startDate: null,
      endDate: null,
    });
  });

  it("ignores a URL date that isn't YYYY-MM-DD", () => {
    renderHistory("?startDate=10/10/26");

    expect(useActivities).toHaveBeenLastCalledWith({
      startDate: null,
      endDate: null,
    });
  });

  it("shows the date filter only for workouts", async () => {
    renderHistory();
    expect(screen.getByText("From")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("radio", { name: "Alcohol" }));

    expect(screen.queryByText("From")).not.toBeInTheDocument();
  });

  it.each([
    ["Alcohol", "Alcohol table"],
    ["Illness", "Illnesses table"],
    ["Injury", "Injuries table (1)"],
    ["Travel", "Trips table"],
  ])("shows the %s table when picked", async (option, table) => {
    renderHistory();

    await userEvent.click(screen.getByRole("radio", { name: option }));

    expect(screen.getByText(table)).toBeInTheDocument();
    expect(screen.queryByText(/Workouts table/)).not.toBeInTheDocument();
  });

  it("shows a spinner while the selected list loads", () => {
    queries.activities = { isPending: true, error: null };
    renderHistory();

    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
    expect(screen.queryByText(/Workouts table/)).not.toBeInTheDocument();
  });

  it("says when the selected list fails to load", () => {
    queries.activities = { isPending: false, error: new Error("500") };
    renderHistory();

    expect(
      screen.getByText("Unable to load your history."),
    ).toBeInTheDocument();
  });

  it("opens the edit modal for the row that was picked", async () => {
    renderHistory();

    await userEvent.click(screen.getByRole("button", { name: "Edit w1" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Editing workout w1");
  });

  it("opens the injury edit modal from the injuries table", async () => {
    renderHistory();

    await userEvent.click(screen.getByRole("radio", { name: "Injury" }));
    await userEvent.click(screen.getByRole("button", { name: "Edit i1" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Editing injury i1");
  });
});
