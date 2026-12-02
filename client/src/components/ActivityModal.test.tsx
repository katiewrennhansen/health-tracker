import type { Activity } from "@health-tracker/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ActivityModal } from "@/components/ActivityModal";

// The form has its own tests; the stand-in shows what it was given and can "save".
vi.mock("@/features/LogEvents/ActivityForm", () => ({
  ActivityForm: ({
    activity,
    onSaved,
  }: {
    activity?: Activity;
    onSaved: () => void;
  }) => (
    <button onClick={onSaved}>Save form for {activity?.id ?? "new"}</button>
  ),
}));

const run: Activity = {
  id: "w1",
  date: "2026-11-20",
  type: "run",
  durationMinutes: 30,
  effort: 5,
  createdAt: "2026-11-20T08:00:00Z",
};

describe("ActivityModal", () => {
  it("opens an empty form to add an activity", () => {
    render(<ActivityModal onClose={vi.fn()} />);

    expect(screen.getByRole("dialog")).toBeVisible();
    expect(
      screen.getByRole("heading", { name: "Add activity" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Save form for new")).toBeInTheDocument();
  });

  it("passes the activity to the form when editing", () => {
    render(<ActivityModal activity={run} onClose={vi.fn()} />);

    expect(
      screen.getByRole("heading", { name: "Edit activity" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Save form for w1")).toBeInTheDocument();
  });

  it("closes once the form is saved", async () => {
    const onClose = vi.fn();
    render(<ActivityModal onClose={onClose} />);

    await userEvent.click(screen.getByText("Save form for new"));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
