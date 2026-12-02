import type { Activity } from "@health-tracker/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DayEntryRow } from "@/features/Today/DayEntryRow";
import type { DayEntry } from "@/utils/daySummaryUtils";

const ride: Activity = {
  id: "a1",
  date: "2026-11-21",
  type: "ride",
  durationMinutes: 90,
  effort: 6,
  createdAt: "2026-11-21T08:00:00Z",
};

const entry: DayEntry = {
  kind: "workout",
  record: ride,
  title: "Ride · 90 min",
  detail: "Effort 6 · load 540",
};

describe("DayEntryRow", () => {
  it("shows what was logged and its detail", () => {
    render(
      <ul>
        <DayEntryRow entry={entry} onEdit={vi.fn()} />
      </ul>,
    );
    expect(screen.getByText("Ride · 90 min")).toBeInTheDocument();
    expect(screen.getByText("Effort 6 · load 540")).toBeInTheDocument();
  });

  it("calls onEdit from an Edit button named after the entry", async () => {
    const onEdit = vi.fn();
    render(
      <ul>
        <DayEntryRow entry={entry} onEdit={onEdit} />
      </ul>,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Edit Ride · 90 min" }),
    );
    expect(onEdit).toHaveBeenCalledOnce();
  });
});
