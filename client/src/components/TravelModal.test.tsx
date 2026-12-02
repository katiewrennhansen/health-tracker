import type { Travel } from "@health-tracker/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { TravelModal } from "@/components/TravelModal";

// The form has its own tests; the stand-in shows what it was given and can "save".
vi.mock("@/features/LogEvents/TravelForm", () => ({
  TravelForm: ({ trip, onSaved }: { trip?: Travel; onSaved: () => void }) => (
    <button onClick={onSaved}>Save form for {trip?.id ?? "new"}</button>
  ),
}));

const denver: Travel = {
  id: "t1",
  startDate: "2026-11-05",
  endDate: "2026-11-10",
  destination: "Denver",
  altitudeM: 1600,
  timeZoneShift: -2,
  notes: null,
  createdAt: "2026-11-05T09:00:00Z",
  updatedAt: "2026-11-05T09:00:00Z",
};

describe("TravelModal", () => {
  it("opens an empty form to log a trip", () => {
    render(<TravelModal onClose={vi.fn()} />);

    expect(
      screen.getByRole("heading", { name: "Log trip" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Save form for new")).toBeInTheDocument();
  });

  it("passes the trip to the form when editing", () => {
    render(<TravelModal trip={denver} onClose={vi.fn()} />);

    expect(
      screen.getByRole("heading", { name: "Edit trip" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Save form for t1")).toBeInTheDocument();
  });

  it("closes once the form is saved", async () => {
    const onClose = vi.fn();
    render(<TravelModal onClose={onClose} />);

    await userEvent.click(screen.getByText("Save form for new"));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
