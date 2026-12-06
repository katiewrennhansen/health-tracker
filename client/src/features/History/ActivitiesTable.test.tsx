import type { Activity } from "@health-tracker/shared";
import type * as HeroUI from "@heroui/react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ActivitiesTable } from "@/features/History/ActivitiesTable";

const { deleteActivity, toast } = vi.hoisted(() => ({
  deleteActivity: {
    mutateAsync: vi.fn(),
    isPending: false,
    variables: undefined,
  },
  toast: { success: vi.fn(), danger: vi.fn() },
}));
vi.mock("@/queries/useActivitiesMutations", () => ({
  useActivitiesMutation: () => ({ deleteActivity }),
}));
vi.mock("@heroui/react", async (importOriginal) => ({
  ...(await importOriginal<typeof HeroUI>()),
  toast,
}));
// The edit modal is tested with its form; a stand-in shows which row it opened for.
vi.mock("@/components/ActivityModal", () => ({
  ActivityModal: ({
    activity,
    onClose,
  }: {
    activity: Activity;
    onClose: () => void;
  }) => (
    <div role="dialog">
      Editing {activity.id}
      <button type="button" onClick={onClose}>
        Close
      </button>
    </div>
  ),
}));
// The table loads its own pages; a stand-in hook returns what each test sets.
const usePaginatedActivities = vi.hoisted(() => vi.fn());
vi.mock("@/queries/usePaginatedActivities", () => ({ usePaginatedActivities }));

type ListState = {
  data: Activity[] | undefined;
  isPending: boolean;
  error: Error | null;
  hasNextPage?: boolean;
};

/** Sets what the stand-in hook returns, from a plain query state. */
const mockList = ({
  data,
  isPending,
  error,
  hasNextPage = false,
}: ListState) => {
  const loadMore = {
    watchEnd: vi.fn(),
    hasNextPage,
    isFetchingNextPage: false,
  };
  usePaginatedActivities.mockReturnValue({
    items: data ?? [],
    isPending,
    error,
    loadMore,
  });
  return loadMore;
};

/** Renders the table with `data` as its loaded list. */
const renderTable = (data: Activity[]) => {
  mockList({ data, isPending: false, error: null });
  return render(<ActivitiesTable dates={{}} />);
};

const ride: Activity = {
  id: "w1",
  date: "2026-11-20",
  type: "ride",
  durationMinutes: 90,
  effort: 6,
  createdAt: "2026-11-20T08:00:00Z",
};

/** A row's cells in column order: the row header, then the plain cells. */
const cellText = (row: HTMLElement) =>
  [
    within(row).getByRole("rowheader"),
    ...within(row).getAllByRole("gridcell"),
  ].map((cell) => cell.textContent);

beforeEach(() => {
  vi.clearAllMocks();
});

describe("ActivitiesTable", () => {
  it("shows a row per workout", () => {
    renderTable([ride]);

    const row = screen.getByRole("row", { name: /Nov 20 2026/ });
    expect(cellText(row).slice(0, 4)).toEqual([
      "Nov 20 2026",
      "ride",
      "90 min",
      "6 / 10",
    ]);
  });

  it("says so when there are no workouts", () => {
    renderTable([]);
    expect(screen.getByText("No activities yet.")).toBeInTheDocument();
  });

  it("opens the edit modal for the row's workout", async () => {
    renderTable([ride]);

    await userEvent.click(
      screen.getByRole("button", { name: "Edit ride on 2026-11-20" }),
    );
    expect(screen.getByRole("dialog")).toHaveTextContent(`Editing ${ride.id}`);

    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("deletes the workout and confirms", async () => {
    renderTable([ride]);

    await userEvent.click(
      screen.getByRole("button", { name: "Delete ride on 2026-11-20" }),
    );
    expect(deleteActivity.mutateAsync).toHaveBeenCalledWith("w1");
    expect(toast.success).toHaveBeenCalledWith("Activity deleted");
  });

  it("tells the user when deleting fails", async () => {
    deleteActivity.mutateAsync.mockRejectedValueOnce(new Error("500"));
    renderTable([ride]);

    await userEvent.click(
      screen.getByRole("button", { name: "Delete ride on 2026-11-20" }),
    );
    expect(toast.danger).toHaveBeenCalledWith("Failed to delete activity");
  });

  it("asks for the entries in the given date range", () => {
    mockList({ data: [], isPending: false, error: null });
    const dates = { startDate: "2026-11-01", endDate: "2026-11-30" };
    render(<ActivitiesTable dates={dates} />);

    expect(usePaginatedActivities).toHaveBeenCalledWith(dates);
  });

  it("shows a loading skeleton while the entries load", () => {
    mockList({
      data: undefined,
      isPending: true,
      error: null,
    });
    render(<ActivitiesTable dates={{}} />);

    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
  });

  it("says when the entries fail to load", () => {
    mockList({
      data: undefined,
      isPending: false,
      error: new Error("500"),
    });
    render(<ActivitiesTable dates={{}} />);

    expect(
      screen.getByText("Unable to load your activities."),
    ).toBeInTheDocument();
  });

  it("gives the Table the hook's loadMore, so scrolling to the end loads more", () => {
    const loadMore = mockList({
      data: [ride],
      isPending: false,
      error: null,
      hasNextPage: true,
    });
    render(<ActivitiesTable dates={{}} />);

    // The Table puts the hook's callback ref on its end-of-rows marker (tested with the Table).
    expect(loadMore.watchEnd).toHaveBeenCalledWith(expect.any(HTMLDivElement));
  });
});
