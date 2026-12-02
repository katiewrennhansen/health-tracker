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
    render(<AlcoholTable entries={[entry]} onEdit={vi.fn()} />);
    expect(
      screen.getByRole("rowheader", { name: "Nov 20 2026" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("gridcell", { name: "3" })).toBeInTheDocument();
  });

  it("says so when nothing is logged", () => {
    render(<AlcoholTable entries={[]} onEdit={vi.fn()} />);
    expect(screen.getByText("No drinks logged.")).toBeInTheDocument();
  });

  it("edits and deletes the row's entry", async () => {
    const onEdit = vi.fn();
    render(<AlcoholTable entries={[entry]} onEdit={onEdit} />);

    await userEvent.click(
      screen.getByRole("button", { name: "Edit drinks on Nov 20 2026" }),
    );
    expect(onEdit).toHaveBeenCalledWith(entry);

    await userEvent.click(
      screen.getByRole("button", { name: "Delete drinks on Nov 20 2026" }),
    );
    expect(deleteAlcohol.mutateAsync).toHaveBeenCalledWith("d1");
    expect(toast.success).toHaveBeenCalledWith("Alcohol entry deleted");
  });

  it("tells the user when deleting fails", async () => {
    deleteAlcohol.mutateAsync.mockRejectedValueOnce(new Error("500"));
    render(<AlcoholTable entries={[entry]} onEdit={vi.fn()} />);

    await userEvent.click(
      screen.getByRole("button", { name: "Delete drinks on Nov 20 2026" }),
    );
    expect(toast.danger).toHaveBeenCalledWith("Failed to delete alcohol entry");
  });
});
