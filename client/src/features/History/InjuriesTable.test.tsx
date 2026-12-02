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
    render(<InjuriesTable injuries={[knee, healed]} onEdit={vi.fn()} />);

    expect(screen.getByText("knee")).toBeInTheDocument();
    expect(screen.getByText("4 / 10")).toBeInTheDocument();
    expect(screen.getByText("Ongoing")).toBeInTheDocument();
    expect(screen.getByText("Sep 20 2026")).toBeInTheDocument();
  });

  it("says so when nothing is logged", () => {
    render(<InjuriesTable injuries={[]} onEdit={vi.fn()} />);
    expect(screen.getByText("No injuries logged.")).toBeInTheDocument();
  });

  it("edits and deletes the row's injury", async () => {
    const onEdit = vi.fn();
    render(<InjuriesTable injuries={[knee]} onEdit={onEdit} />);

    await userEvent.click(
      screen.getByRole("button", { name: "Edit knee injury from Nov 16 2026" }),
    );
    expect(onEdit).toHaveBeenCalledWith(knee);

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
    render(<InjuriesTable injuries={[knee]} onEdit={vi.fn()} />);

    await userEvent.click(
      screen.getByRole("button", {
        name: "Delete knee injury from Nov 16 2026",
      }),
    );
    expect(toast.danger).toHaveBeenCalledWith("Failed to delete injury");
  });
});
