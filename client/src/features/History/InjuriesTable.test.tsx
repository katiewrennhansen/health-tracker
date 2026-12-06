import type { Injury } from "@health-tracker/shared";
import type * as HeroUI from "@heroui/react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { InjuriesTable } from "@/features/History/InjuriesTable";

const { deleteInjury, toast } = vi.hoisted(() => ({
  deleteInjury: {
    mutateAsync: vi.fn(),
    isPending: false,
    variables: undefined,
  },
  toast: { success: vi.fn(), danger: vi.fn() },
}));
vi.mock("@/queries/useInjuriesMutations", () => ({
  useInjuriesMutations: () => ({ deleteInjury }),
}));
vi.mock("@heroui/react", async (importOriginal) => ({
  ...(await importOriginal<typeof HeroUI>()),
  toast,
}));
// The edit modal is tested with its form; a stand-in shows which row it opened for.
vi.mock("@/components/InjuryModal", () => ({
  InjuryModal: ({
    injury,
    onClose,
  }: {
    injury: Injury;
    onClose: () => void;
  }) => (
    <div role="dialog">
      Editing {injury.id}
      <button type="button" onClick={onClose}>
        Close
      </button>
    </div>
  ),
}));
// The table loads its own list; a stand-in query hook returns what each test sets.
const usePaginatedInjuries = vi.hoisted(() => vi.fn());
vi.mock("@/queries/usePaginatedInjuries", () => ({ usePaginatedInjuries }));

type ListState = {
  data: Injury[] | undefined;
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
  usePaginatedInjuries.mockReturnValue({
    items: data ?? [],
    isPending,
    error,
    loadMore,
  });
  return loadMore;
};

/** Renders the table with `data` as its loaded list. */
const renderTable = (data: Injury[]) => {
  mockList({ data, isPending: false, error: null });
  return render(<InjuriesTable dates={{}} />);
};

const stamps = {
  createdAt: "2026-11-01T00:00:00Z",
  updatedAt: "2026-11-01T00:00:00Z",
};
const knee: Injury = {
  id: "i1",
  startDate: "2026-11-16",
  endDate: null,
  bodyArea: "knee",
  severity: 4,
  ...stamps,
};
const healed: Injury = {
  id: "i2",
  startDate: "2026-09-01",
  endDate: "2026-09-20",
  bodyArea: "ankle",
  severity: 2,
  ...stamps,
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("InjuriesTable", () => {
  it("shows where, how bad, and whether it's healed", () => {
    renderTable([knee, healed]);

    expect(screen.getByText("knee")).toBeInTheDocument();
    expect(screen.getByText("4 / 10")).toBeInTheDocument();
    expect(screen.getByText("Ongoing")).toBeInTheDocument();
    expect(screen.getByText("Sep 20 2026")).toBeInTheDocument();
  });

  it("says so when nothing is logged", () => {
    renderTable([]);
    expect(screen.getByText("No injuries logged.")).toBeInTheDocument();
  });

  it("edits and deletes the row's injury", async () => {
    renderTable([knee]);

    await userEvent.click(
      screen.getByRole("button", { name: "Edit knee injury from Nov 16 2026" }),
    );
    expect(screen.getByRole("dialog")).toHaveTextContent(`Editing ${knee.id}`);

    await userEvent.click(
      screen.getByRole("button", {
        name: "Delete knee injury from Nov 16 2026",
      }),
    );
    expect(deleteInjury.mutateAsync).toHaveBeenCalledWith("i1");
    expect(toast.success).toHaveBeenCalledWith("Injury deleted");
  });

  it("tells the user when deleting fails", async () => {
    deleteInjury.mutateAsync.mockRejectedValueOnce(new Error("500"));
    renderTable([knee]);

    await userEvent.click(
      screen.getByRole("button", {
        name: "Delete knee injury from Nov 16 2026",
      }),
    );
    expect(toast.danger).toHaveBeenCalledWith("Failed to delete injury");
  });

  it("asks for the entries in the given date range", () => {
    mockList({ data: [], isPending: false, error: null });
    const dates = { startDate: "2026-11-01", endDate: "2026-11-30" };
    render(<InjuriesTable dates={dates} />);

    expect(usePaginatedInjuries).toHaveBeenCalledWith(dates);
  });

  it("shows a loading skeleton while the entries load", () => {
    mockList({
      data: undefined,
      isPending: true,
      error: null,
    });
    render(<InjuriesTable dates={{}} />);

    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
  });

  it("says when the entries fail to load", () => {
    mockList({
      data: undefined,
      isPending: false,
      error: new Error("500"),
    });
    render(<InjuriesTable dates={{}} />);

    expect(
      screen.getByText("Unable to load your injuries."),
    ).toBeInTheDocument();
  });

  it("gives the Table the hook's loadMore, so scrolling to the end loads more", () => {
    const loadMore = mockList({
      data: [knee],
      isPending: false,
      error: null,
      hasNextPage: true,
    });
    render(<InjuriesTable dates={{}} />);

    // The Table puts the hook's callback ref on its end-of-rows marker (tested with the Table).
    expect(loadMore.watchEnd).toHaveBeenCalledWith(expect.any(HTMLDivElement));
  });
});
