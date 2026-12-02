import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RatingField } from "@/features/CheckIns/RatingField";

const renderField = (value = 3, onChange = vi.fn()) =>
  render(
    <RatingField
      label="Mood"
      value={value}
      onChange={onChange}
      lowLabel="Low"
      highLabel="Great"
    />,
  );

describe("RatingField", () => {
  it("shows five ratings with the label and the words under each end", () => {
    renderField();

    const group = screen.getByRole("radiogroup", { name: "Mood" });
    expect(within(group).getAllByRole("radio")).toHaveLength(5);
    expect(screen.getByText("Low")).toBeInTheDocument();
    expect(screen.getByText("Great")).toBeInTheDocument();
  });

  it("marks the current value as selected", () => {
    renderField(4);

    expect(screen.getByRole("radio", { name: "4" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "3" })).not.toBeChecked();
  });

  it("reports the picked rating as a number", async () => {
    const onChange = vi.fn();
    renderField(3, onChange);

    await userEvent.click(screen.getByRole("radio", { name: "5" }));

    expect(onChange).toHaveBeenCalledWith(5);
  });
});
