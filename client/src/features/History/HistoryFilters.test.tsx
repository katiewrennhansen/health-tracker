import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { HistoryFilters } from "@/features/History/HistoryFilters";

/** Renders the filters with sensible defaults; override any prop. */
const renderFilters = (
  props: Partial<Parameters<typeof HistoryFilters>[0]> = {},
) =>
  render(
    <HistoryFilters
      view="workouts"
      onViewChange={vi.fn()}
      dates={{ startDate: "2026-03-01", endDate: null }}
      onDatesChange={vi.fn()}
      {...props}
    />,
  );

/** The day segment of the From (index 0) or To (index 1) picker. */
const daySegment = (index: 0 | 1) =>
  screen.getAllByRole("spinbutton", { name: /^day/i })[index] as HTMLElement;

describe("HistoryFilters", () => {
  it("shows the selected view and the dates", () => {
    renderFilters();

    expect(screen.getByRole("radio", { name: "Workouts" })).toBeChecked();
    expect(daySegment(0)).toHaveAttribute("aria-valuenow", "1");
    expect(daySegment(1)).not.toHaveAttribute("aria-valuenow");
  });

  it("reports a new view", async () => {
    const onViewChange = vi.fn();
    renderFilters({ onViewChange });

    await userEvent.click(screen.getByRole("radio", { name: "Alcohol" }));

    expect(onViewChange).toHaveBeenCalledWith("alcohol");
  });

  it("reports only the date that changed", async () => {
    const onDatesChange = vi.fn();
    renderFilters({ onDatesChange });

    await userEvent.click(daySegment(0));
    await userEvent.keyboard("{ArrowUp}");

    expect(onDatesChange).toHaveBeenLastCalledWith({
      startDate: "2026-03-02",
    });
  });
});
