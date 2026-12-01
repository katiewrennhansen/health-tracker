import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { NumberField } from "@/ui/NumberField";

describe("NumberField", () => {
  it("shows the label and current value", () => {
    render(<NumberField label="Drinks" value={2} onChange={vi.fn()} />);
    expect(screen.getByRole("textbox", { name: "Drinks" })).toHaveValue("2");
  });

  it("steps the value up and down with the + and − buttons", async () => {
    const onChange = vi.fn();
    render(
      <NumberField label="Duration" value={30} step={5} onChange={onChange} />,
    );

    await userEvent.click(screen.getByRole("button", { name: /increase/i }));
    expect(onChange).toHaveBeenLastCalledWith(35);

    await userEvent.click(screen.getByRole("button", { name: /decrease/i }));
    expect(onChange).toHaveBeenLastCalledWith(25);
  });

  it("keeps an out-of-range typed value instead of clamping it, so validation can report it", async () => {
    const onChange = vi.fn();
    render(
      <NumberField
        label="Effort"
        value={5}
        minValue={1}
        maxValue={10}
        onChange={onChange}
      />,
    );

    const input = screen.getByRole("textbox", { name: "Effort" });
    await userEvent.clear(input);
    await userEvent.type(input, "20");
    await userEvent.tab();

    expect(onChange).toHaveBeenLastCalledWith(20);
  });

  it("shows the error message and marks the field invalid", () => {
    render(
      <NumberField
        label="Effort"
        value={20}
        onChange={vi.fn()}
        errorMessage="Effort must be between 1 and 10"
      />,
    );

    expect(
      screen.getByText("Effort must be between 1 and 10"),
    ).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Effort" })).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });
});
