import type { Alcohol } from "@health-tracker/shared";
import type * as HeroUI from "@heroui/react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AlcoholTable } from "@/features/History/AlcoholTable";

const { deleteAlcohol, toast } = vi.hoisted(() => ({
  deleteAlcohol: {
    mutateAsync: vi.fn(),
    isPending: false,
    variables: undefined,
  },
  toast: { success: vi.fn(), danger: vi.fn() },
}));
vi.mock("@/queries/useAlcoholMutations", () => ({
  useAlcoholMutations: () => ({ deleteAlcohol }),
}));
vi.mock("@heroui/react", async (importOriginal) => ({
  ...(await importOriginal<typeof HeroUI>()),
  toast,
}));
// The edit modal is tested with its form; a stand-in shows which row it opened for.
vi.mock("@/components/AlcoholModal", () => ({
  AlcoholModal: ({
    entry,
    onClose,
  }: {
    entry: Alcohol;
    onClose: () => void;
  }) => (
    <div role="dialog">
      Editing {entry.id}
      <button type="button" onClick={onClose}>
        Close
      </button>
    </div>
  ),
}));
// The table loads its own list; a stand-in query hook returns what each test sets.
const useAlcohol = vi.hoisted(() => vi.fn());
vi.mock("@/queries/useAlcohol", () => ({ useAlcohol }));

/** Renders the table with `data` as its loaded list. */
const renderTable = (data: Alcohol[]) => {
  useAlcohol.mockReturnValue({ data, isPending: false, error: null });
  return render(<AlcoholTable dates={{}} />);
};

const entry: Alcohol = {
  id: "d1",
  date: "2026-11-20",
  drinks: 3,
  createdAt: "2026-11-20T22:00:00Z",
  updatedAt: "2026-11-20T22:00:00Z",
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("AlcoholTable", () => {
  it("shows the day and number of drinks", () => {
    renderTable([entry]);
    expect(
      screen.getByRole("rowheader", { name: "Nov 20 2026" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("gridcell", { name: "3" })).toBeInTheDocument();
  });

  it("says so when nothing is logged", () => {
    renderTable([]);
    expect(screen.getByText("No drinks logged.")).toBeInTheDocument();
  });

  it("edits and deletes the row's entry", async () => {
    renderTable([entry]);

    await userEvent.click(
      screen.getByRole("button", { name: "Edit drinks on Nov 20 2026" }),
    );
    expect(screen.getByRole("dialog")).toHaveTextContent(`Editing ${entry.id}`);

    await userEvent.click(
      screen.getByRole("button", { name: "Delete drinks on Nov 20 2026" }),
    );
    expect(deleteAlcohol.mutateAsync).toHaveBeenCalledWith("d1");
    expect(toast.success).toHaveBeenCalledWith("Alcohol entry deleted");
  });

  it("tells the user when deleting fails", async () => {
    deleteAlcohol.mutateAsync.mockRejectedValueOnce(new Error("500"));
    renderTable([entry]);

    await userEvent.click(
      screen.getByRole("button", { name: "Delete drinks on Nov 20 2026" }),
    );
    expect(toast.danger).toHaveBeenCalledWith("Failed to delete alcohol entry");
  });

  it("asks for the entries in the given date range", () => {
    useAlcohol.mockReturnValue({ data: [], isPending: false, error: null });
    const dates = { startDate: "2026-11-01", endDate: "2026-11-30" };
    render(<AlcoholTable dates={dates} />);

    expect(useAlcohol).toHaveBeenCalledWith(dates);
  });

  it("shows a spinner while the entries load", () => {
    useAlcohol.mockReturnValue({
      data: undefined,
      isPending: true,
      error: null,
    });
    render(<AlcoholTable dates={{}} />);

    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
    expect(screen.queryByRole("grid")).not.toBeInTheDocument();
  });

  it("says when the entries fail to load", () => {
    useAlcohol.mockReturnValue({
      data: undefined,
      isPending: false,
      error: new Error("500"),
    });
    render(<AlcoholTable dates={{}} />);

    expect(
      screen.getByText("Unable to load your alcohol entries."),
    ).toBeInTheDocument();
  });
});
