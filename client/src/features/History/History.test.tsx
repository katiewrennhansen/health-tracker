import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  type OnUrlUpdateFunction,
  withNuqsTestingAdapter,
} from "nuqs/adapters/testing";
import { describe, expect, it, vi } from "vitest";
import { History } from "@/features/History/History";

type Dates = { startDate: string | null; endDate: string | null };

// The tables load their own entries and have their own tests; stand-ins show which table is on
// screen and the date range it was given.
const stub = vi.hoisted(
  () => (name: string) =>
    function TableStub({ dates }: { dates: Dates }) {
      return (
        <div>
          {name} table ({dates.startDate ?? "any"} to {dates.endDate ?? "any"})
        </div>
      );
    },
);
vi.mock("@/features/History/ActivitiesTable", () => ({
  ActivitiesTable: stub("Workouts"),
}));
vi.mock("@/features/History/AlcoholTable", () => ({
  AlcoholTable: stub("Alcohol"),
}));
vi.mock("@/features/History/IllnessesTable", () => ({
  IllnessesTable: stub("Illnesses"),
}));
vi.mock("@/features/History/InjuriesTable", () => ({
  InjuriesTable: stub("Injuries"),
}));
vi.mock("@/features/History/TripsTable", () => ({ TripsTable: stub("Trips") }));

/** Renders the page with `searchParams` as the URL's query string. */
const renderHistory = (searchParams = "", onUrlUpdate?: OnUrlUpdateFunction) =>
  render(<History />, {
    wrapper: withNuqsTestingAdapter({ searchParams, onUrlUpdate }),
  });

describe("History", () => {
  it("opens on the workouts table with no date range", () => {
    renderHistory();

    expect(screen.getByRole("heading", { name: "History" })).toBeVisible();
    expect(screen.getByText("Workouts table (any to any)")).toBeInTheDocument();
  });

  it("gives the table the date range in the URL", () => {
    renderHistory("?startDate=2026-03-01&endDate=2026-03-31");

    expect(
      screen.getByText("Workouts table (2026-03-01 to 2026-03-31)"),
    ).toBeInTheDocument();
  });

  it("ignores a URL date that isn't YYYY-MM-DD", () => {
    renderHistory("?startDate=10/10/26");

    expect(screen.getByText("Workouts table (any to any)")).toBeInTheDocument();
  });

  it.each([
    ["Alcohol", "Alcohol table"],
    ["Illness", "Illnesses table"],
    ["Injury", "Injuries table"],
    ["Travel", "Trips table"],
  ])("shows the %s table when picked", async (option, table) => {
    renderHistory();

    await userEvent.click(screen.getByRole("radio", { name: option }));

    expect(screen.getByText(new RegExp(table))).toBeInTheDocument();
    expect(screen.queryByText(/Workouts table/)).not.toBeInTheDocument();
  });

  it("keeps the date filter when switching view", async () => {
    renderHistory();

    await userEvent.click(screen.getByRole("radio", { name: "Alcohol" }));

    expect(screen.getByText("From")).toBeInTheDocument();
  });

  it("clears the dates from the URL when switching view", async () => {
    const onUrlUpdate = vi.fn<OnUrlUpdateFunction>();
    renderHistory("?startDate=2026-03-01&endDate=2026-03-31", onUrlUpdate);

    await userEvent.click(screen.getByRole("radio", { name: "Alcohol" }));

    await waitFor(() => {
      expect(onUrlUpdate.mock.lastCall?.[0].queryString).toBe("");
    });
  });
});
