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
    render(<IllnessesTable illnesses={[ongoing, over]} onEdit={vi.fn()} />);

    expect(screen.getByText("Moderate")).toBeInTheDocument();
    expect(
      screen.getByText("Sore throat, Shortness of breath"),
    ).toBeInTheDocument();
    expect(screen.getByText("Ongoing")).toBeInTheDocument();
    expect(screen.getByText("Oct 05 2026")).toBeInTheDocument();
  });

  it("says so when nothing is logged", () => {
    render(<IllnessesTable illnesses={[]} onEdit={vi.fn()} />);
    expect(screen.getByText("No illnesses logged.")).toBeInTheDocument();
  });

  it("edits and deletes the row's illness", async () => {
    const onEdit = vi.fn();
    render(<IllnessesTable illnesses={[ongoing]} onEdit={onEdit} />);

    await userEvent.click(
      screen.getByRole("button", { name: "Edit illness from Nov 18 2026" }),
    );
    expect(onEdit).toHaveBeenCalledWith(ongoing);

    await userEvent.click(
      screen.getByRole("button", { name: "Delete illness from Nov 18 2026" }),
    );
    expect(deleteIllness.mutateAsync).toHaveBeenCalledWith("s1");
    expect(toast.success).toHaveBeenCalledWith("Illness deleted");
  });

  it("tells the user when deleting fails", async () => {
    deleteIllness.mutateAsync.mockRejectedValueOnce(new Error("500"));
    render(<IllnessesTable illnesses={[ongoing]} onEdit={vi.fn()} />);

    await userEvent.click(
      screen.getByRole("button", { name: "Delete illness from Nov 18 2026" }),
    );
    expect(toast.danger).toHaveBeenCalledWith("Failed to delete illness");
  });
});
