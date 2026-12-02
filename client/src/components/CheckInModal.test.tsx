import type { CheckIn } from "@health-tracker/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CheckInModal } from "@/components/CheckInModal";

// The form has its own tests; the stand-in shows what it was given and can "save".
vi.mock("@/features/CheckIns/CheckInForm", () => ({
  CheckInForm: ({
    checkIn,
    onSaved,
  }: {
    checkIn?: CheckIn;
    onSaved: () => void;
  }) => <button onClick={onSaved}>Save form for {checkIn?.id ?? "new"}</button>,
}));

const checkIn: CheckIn = {
  id: "c1",
  date: "2026-11-20",
  sleepMinutes: 450,
  soreness: 2,
  stress: 2,
  mood: 4,
  energy: 4,
  createdAt: "2026-11-20T07:00:00Z",
  updatedAt: "2026-11-20T07:00:00Z",
};

describe("CheckInModal", () => {
  it("opens an empty form for this morning's check-in", () => {
    render(<CheckInModal onClose={vi.fn()} />);

    expect(
      screen.getByRole("heading", { name: "Morning check-in" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Save form for new")).toBeInTheDocument();
  });

  it("names the day and passes the check-in to the form when editing", () => {
    render(<CheckInModal checkIn={checkIn} onClose={vi.fn()} />);

    expect(
      screen.getByRole("heading", { name: "Edit check-in · Nov 20 2026" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Save form for c1")).toBeInTheDocument();
  });

  it("closes once the form is saved", async () => {
    const onClose = vi.fn();
    render(<CheckInModal onClose={onClose} />);

    await userEvent.click(screen.getByText("Save form for new"));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
