import type { Activity, Injury } from "@health-tracker/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
vi.mock("@/queries/useActivities", () => ({
  useActivities: () => queries.activities,
}));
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

beforeEach(() => {
  queries.activities = loaded([run]);
  queries.injuries = loaded([knee]);
});

describe("History", () => {
  it("opens on the workouts table", () => {
    render(<History />);

    expect(screen.getByRole("heading", { name: "History" })).toBeVisible();
    expect(screen.getByText("Workouts table (1)")).toBeInTheDocument();
  });

  it.each([
    ["Alcohol", "Alcohol table"],
    ["Illness", "Illnesses table"],
    ["Injury", "Injuries table (1)"],
    ["Travel", "Trips table"],
  ])("shows the %s table when picked", async (option, table) => {
    render(<History />);

    await userEvent.click(screen.getByRole("radio", { name: option }));

    expect(screen.getByText(table)).toBeInTheDocument();
    expect(screen.queryByText(/Workouts table/)).not.toBeInTheDocument();
  });

  it("shows a spinner while the selected list loads", () => {
    queries.activities = { isPending: true, error: null };
    render(<History />);

    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
    expect(screen.queryByText(/Workouts table/)).not.toBeInTheDocument();
  });

  it("says when the selected list fails to load", () => {
    queries.activities = { isPending: false, error: new Error("500") };
    render(<History />);

    expect(
      screen.getByText("Unable to load your history."),
    ).toBeInTheDocument();
  });

  it("opens the edit modal for the row that was picked", async () => {
    render(<History />);

    await userEvent.click(screen.getByRole("button", { name: "Edit w1" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Editing workout w1");
  });

  it("opens the injury edit modal from the injuries table", async () => {
    render(<History />);

    await userEvent.click(screen.getByRole("radio", { name: "Injury" }));
    await userEvent.click(screen.getByRole("button", { name: "Edit i1" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("Editing injury i1");
  });
});
