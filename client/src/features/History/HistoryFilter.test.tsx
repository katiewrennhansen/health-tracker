import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { HistoryFilter } from "@/features/History/HistoryFilter";

describe("HistoryFilter", () => {
  it("lists each kind of entry and marks the selected one", () => {
    render(<HistoryFilter value="injuries" onChange={vi.fn()} />);

    expect(screen.getAllByRole("radio").map((o) => o.textContent)).toEqual([
      "Workouts",
      "Alcohol",
      "Illness",
      "Injury",
      "Travel",
    ]);
    expect(screen.getByRole("radio", { name: "Injury" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  it("calls onChange with the view that was picked", async () => {
    const onChange = vi.fn();
    render(<HistoryFilter value="workouts" onChange={onChange} />);

    await userEvent.click(screen.getByRole("radio", { name: "Travel" }));
    expect(onChange).toHaveBeenCalledWith("trips");
  });
});
