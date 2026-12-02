import type { Travel } from "@health-tracker/shared";
import type * as HeroUI from "@heroui/react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TripsTable } from "@/features/History/TripsTable";

const { deleteTravel, toast } = vi.hoisted(() => ({
  deleteTravel: {
    mutateAsync: vi.fn(),
    isPending: false,
    variables: undefined,
  },
  toast: { success: vi.fn(), danger: vi.fn() },
}));
vi.mock("@/queries/useTravelMutations", () => ({
  useTravelMutations: () => ({ deleteTravel }),
}));
vi.mock("@heroui/react", async (importOriginal) => ({
  ...(await importOriginal<typeof HeroUI>()),
  toast,
}));
// The edit modal is tested with its form; a stand-in shows which row it opened for.
vi.mock("@/components/TravelModal", () => ({
  TravelModal: ({ trip, onClose }: { trip: Travel; onClose: () => void }) => (
    <div role="dialog">
      Editing {trip.id}
      <button type="button" onClick={onClose}>
        Close
      </button>
    </div>
  ),
}));
// The table loads its own list; a stand-in query hook returns what each test sets.
const useTravel = vi.hoisted(() => vi.fn());
vi.mock("@/queries/useTravel", () => ({ useTravel }));

/** Renders the table with `data` as its loaded list. */
const renderTable = (data: Travel[]) => {
  useTravel.mockReturnValue({ data, isPending: false, error: null });
  return render(<TripsTable dates={{}} />);
};

const stamps = {
  createdAt: "2026-11-01T00:00:00Z",
  updatedAt: "2026-11-01T00:00:00Z",
};
const denver: Travel = {
  id: "t1",
  startDate: "2026-11-05",
  endDate: "2026-11-10",
  destination: "Denver",
  altitudeM: 1600,
  timeZoneShift: -2,
  notes: null,
  ...stamps,
};
const away: Travel = {
  id: "t2",
  startDate: "2026-11-28",
  endDate: null,
  destination: "Tokyo",
  altitudeM: null,
  timeZoneShift: 9,
  notes: null,
  ...stamps,
};

/** A row's cells in column order: the row header, then the plain cells. */
const cellText = (row: HTMLElement) =>
  [
    within(row).getByRole("rowheader"),
    ...within(row).getAllByRole("gridcell"),
  ].map((cell) => cell.textContent);

/** The first five cells (everything but Actions) of the trip's row. */
const cellsOf = (destination: string) => {
  const row = screen
    .getByRole("rowheader", { name: destination })
    .closest("tr");
  if (!row) throw new Error(`No row for ${destination}`);
  return cellText(row).slice(0, 5);
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("TripsTable", () => {
  it("shows dates, altitude and the time zone change", () => {
    renderTable([denver, away]);

    expect(cellsOf("Denver")).toEqual([
      "Denver",
      "Nov 05 2026",
      "Nov 10 2026",
      "1,600 m",
      "−2 h",
    ]);
    // Still away, no altitude given, travelling east.
    expect(cellsOf("Tokyo")).toEqual([
      "Tokyo",
      "Nov 28 2026",
      "Away",
      "—",
      "+9 h",
    ]);
  });

  it("says so when nothing is logged", () => {
    renderTable([]);
    expect(screen.getByText("No trips logged.")).toBeInTheDocument();
  });

  it("edits and deletes the row's trip", async () => {
    renderTable([denver]);

    await userEvent.click(
      screen.getByRole("button", { name: "Edit trip to Denver" }),
    );
    expect(screen.getByRole("dialog")).toHaveTextContent(
      `Editing ${denver.id}`,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Delete trip to Denver" }),
    );
    expect(deleteTravel.mutateAsync).toHaveBeenCalledWith("t1");
    expect(toast.success).toHaveBeenCalledWith("Trip deleted");
  });

  it("tells the user when deleting fails", async () => {
    deleteTravel.mutateAsync.mockRejectedValueOnce(new Error("500"));
    renderTable([denver]);

    await userEvent.click(
      screen.getByRole("button", { name: "Delete trip to Denver" }),
    );
    expect(toast.danger).toHaveBeenCalledWith("Failed to delete trip");
  });

  it("asks for the entries in the given date range", () => {
    useTravel.mockReturnValue({ data: [], isPending: false, error: null });
    const dates = { startDate: "2026-11-01", endDate: "2026-11-30" };
    render(<TripsTable dates={dates} />);

    expect(useTravel).toHaveBeenCalledWith(dates);
  });

  it("shows a spinner while the entries load", () => {
    useTravel.mockReturnValue({
      data: undefined,
      isPending: true,
      error: null,
    });
    render(<TripsTable dates={{}} />);

    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
  });

  it("says when the entries fail to load", () => {
    useTravel.mockReturnValue({
      data: undefined,
      isPending: false,
      error: new Error("500"),
    });
    render(<TripsTable dates={{}} />);

    expect(screen.getByText("Unable to load your trips.")).toBeInTheDocument();
  });
});
