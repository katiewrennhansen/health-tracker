import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DayEntryRow } from "@/features/Today/DayEntryRow";

describe("DayEntryRow", () => {
  it("shows what was logged and its detail", () => {
    render(
      <ul>
        <DayEntryRow
          kind="workout"
          title="Ride · 90 min"
          detail="Effort 6 · load 540"
          onEdit={vi.fn()}
        />
      </ul>,
    );
    expect(screen.getByText("Ride · 90 min")).toBeInTheDocument();
    expect(screen.getByText("Effort 6 · load 540")).toBeInTheDocument();
  });

  it("calls onEdit from an Edit button named after the entry", async () => {
    const onEdit = vi.fn();
    render(
      <ul>
        <DayEntryRow
          kind="workout"
          title="Ride · 90 min"
          detail="Effort 6 · load 540"
          onEdit={onEdit}
        />
      </ul>,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Edit Ride · 90 min" }),
    );
    expect(onEdit).toHaveBeenCalledOnce();
  });
});
