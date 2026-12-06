import type { Illness } from "@health-tracker/shared";
import type * as HeroUI from "@heroui/react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { IllnessesTable } from "@/features/History/IllnessesTable";

const { deleteIllness, toast } = vi.hoisted(() => ({
  deleteIllness: {
    mutateAsync: vi.fn(),
    isPending: false,
    variables: undefined,
  },
  toast: { success: vi.fn(), danger: vi.fn() },
}));
vi.mock("@/queries/useIllnessesMutations", () => ({
  useIllnessesMutations: () => ({ deleteIllness }),
}));
vi.mock("@heroui/react", async (importOriginal) => ({
  ...(await importOriginal<typeof HeroUI>()),
  toast,
}));
// The edit modal is tested with its form; a stand-in shows which row it opened for.
vi.mock("@/components/IllnessModal", () => ({
  IllnessModal: ({
    illness,
    onClose,
  }: {
    illness: Illness;
    onClose: () => void;
  }) => (
    <div role="dialog">
      Editing {illness.id}
      <button type="button" onClick={onClose}>
        Close
      </button>
    </div>
  ),
}));
// The table loads its own list; a stand-in query hook returns what each test sets.
const usePaginatedIllnesses = vi.hoisted(() => vi.fn());
vi.mock("@/queries/usePaginatedIllnesses", () => ({ usePaginatedIllnesses }));

type ListState = {
  data: Illness[] | undefined;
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
  usePaginatedIllnesses.mockReturnValue({
    items: data ?? [],
    isPending,
    error,
    loadMore,
  });
  return loadMore;
};

/** Renders the table with `data` as its loaded list. */
const renderTable = (data: Illness[]) => {
  mockList({ data, isPending: false, error: null });
  return render(<IllnessesTable dates={{}} />);
};

const stamps = {
  createdAt: "2026-11-01T00:00:00Z",
  updatedAt: "2026-11-01T00:00:00Z",
};
const ongoing: Illness = {
  id: "s1",
  startDate: "2026-11-18",
  endDate: null,
  severity: "moderate",
  symptoms: ["sore_throat", "shortness_of_breath"],
  ...stamps,
};
const over: Illness = {
  id: "s2",
  startDate: "2026-10-01",
  endDate: "2026-10-05",
  severity: "mild",
  symptoms: ["cough"],
  ...stamps,
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("IllnessesTable", () => {
  it("shows severity, readable symptoms, and whether it's over", () => {
    renderTable([ongoing, over]);

    expect(screen.getByText("Moderate")).toBeInTheDocument();
    expect(
      screen.getByText("Sore throat, Shortness of breath"),
    ).toBeInTheDocument();
    expect(screen.getByText("Ongoing")).toBeInTheDocument();
    expect(screen.getByText("Oct 05 2026")).toBeInTheDocument();
  });

  it("says so when nothing is logged", () => {
    renderTable([]);
    expect(screen.getByText("No illnesses logged.")).toBeInTheDocument();
  });

  it("edits and deletes the row's illness", async () => {
    renderTable([ongoing]);

    await userEvent.click(
      screen.getByRole("button", { name: "Edit illness from Nov 18 2026" }),
    );
    expect(screen.getByRole("dialog")).toHaveTextContent(
      `Editing ${ongoing.id}`,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Delete illness from Nov 18 2026" }),
    );
    expect(deleteIllness.mutateAsync).toHaveBeenCalledWith("s1");
    expect(toast.success).toHaveBeenCalledWith("Illness deleted");
  });

  it("tells the user when deleting fails", async () => {
    deleteIllness.mutateAsync.mockRejectedValueOnce(new Error("500"));
    renderTable([ongoing]);

    await userEvent.click(
      screen.getByRole("button", { name: "Delete illness from Nov 18 2026" }),
    );
    expect(toast.danger).toHaveBeenCalledWith("Failed to delete illness");
  });

  it("asks for the entries in the given date range", () => {
    mockList({ data: [], isPending: false, error: null });
    const dates = { startDate: "2026-11-01", endDate: "2026-11-30" };
    render(<IllnessesTable dates={dates} />);

    expect(usePaginatedIllnesses).toHaveBeenCalledWith(dates);
  });

  it("shows a loading skeleton while the entries load", () => {
    mockList({
      data: undefined,
      isPending: true,
      error: null,
    });
    render(<IllnessesTable dates={{}} />);

    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
  });

  it("says when the entries fail to load", () => {
    mockList({
      data: undefined,
      isPending: false,
      error: new Error("500"),
    });
    render(<IllnessesTable dates={{}} />);

    expect(
      screen.getByText("Unable to load your illnesses."),
    ).toBeInTheDocument();
  });

  it("gives the Table the hook's loadMore, so scrolling to the end loads more", () => {
    const loadMore = mockList({
      data: [ongoing],
      isPending: false,
      error: null,
      hasNextPage: true,
    });
    render(<IllnessesTable dates={{}} />);

    // The Table puts the hook's callback ref on its end-of-rows marker (tested with the Table).
    expect(loadMore.watchEnd).toHaveBeenCalledWith(expect.any(HTMLDivElement));
  });
});
