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
    render(
      <ActivitiesTable activities={[ride]} handleOpenActivityModal={vi.fn()} />,
    );

    const row = screen.getByRole("row", { name: /Nov 20 2026/ });
    expect(cellText(row).slice(0, 4)).toEqual([
      "Nov 20 2026",
      "ride",
      "90 min",
      "6 / 10",
    ]);
  });

  it("says so when there are no workouts", () => {
    render(
      <ActivitiesTable activities={[]} handleOpenActivityModal={vi.fn()} />,
    );
    expect(screen.getByText("No activities yet.")).toBeInTheDocument();
  });

  it("opens the edit modal for the row's workout", async () => {
    const onEdit = vi.fn();
    render(
      <ActivitiesTable activities={[ride]} handleOpenActivityModal={onEdit} />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Edit ride on 2026-11-20" }),
    );
    expect(onEdit).toHaveBeenCalledWith(ride);
  });

  it("deletes the workout and confirms", async () => {
    render(
      <ActivitiesTable activities={[ride]} handleOpenActivityModal={vi.fn()} />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Delete ride on 2026-11-20" }),
    );
    expect(deleteActivity.mutateAsync).toHaveBeenCalledWith("w1");
    expect(toast.success).toHaveBeenCalledWith("Activity deleted");
  });

  it("tells the user when deleting fails", async () => {
    deleteActivity.mutateAsync.mockRejectedValueOnce(new Error("500"));
    render(
      <ActivitiesTable activities={[ride]} handleOpenActivityModal={vi.fn()} />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Delete ride on 2026-11-20" }),
    );
    expect(toast.danger).toHaveBeenCalledWith("Failed to delete activity");
  });
});
