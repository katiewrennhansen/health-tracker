import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { EventTypePicker } from "@/features/LogEvents/EventTypePicker";

describe("EventTypePicker", () => {
  it("lists every kind of event, in order", () => {
    render(<EventTypePicker value="workout" onChange={vi.fn()} />);

    const options = screen.getAllByRole("radio");
    expect(options.map((o) => o.textContent)).toEqual([
      "WorkoutType, duration, effort",
      "AlcoholDrinks on a day",
      "IllnessCold, flu, bug",
      "InjuryPain or strain",
      "TravelAltitude, time zones",
    ]);
  });

  it("marks the selected kind as pressed", () => {
    render(<EventTypePicker value="injury" onChange={vi.fn()} />);

    expect(screen.getByRole("radio", { name: /injury/i })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.getByRole("radio", { name: /workout/i })).toHaveAttribute(
      "aria-checked",
      "false",
    );
  });

  it("calls onChange with the kind that was picked", async () => {
    const onChange = vi.fn();
    render(<EventTypePicker value="workout" onChange={onChange} />);

    await userEvent.click(screen.getByRole("radio", { name: /travel/i }));
    expect(onChange).toHaveBeenCalledWith("travel");
  });
});
