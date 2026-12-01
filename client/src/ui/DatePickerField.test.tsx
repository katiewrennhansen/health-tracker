import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DatePickerField } from "@/ui/DatePickerField";

/** Renders the field with sensible defaults; override any prop. */
const renderField = (
  props: Partial<Parameters<typeof DatePickerField>[0]> = {},
) =>
  render(
    <DatePickerField
      label="Started"
      calendarLabel="Start date"
      name="startDate"
      value="2026-11-18"
      onChange={vi.fn()}
      onBlur={vi.fn()}
      {...props}
    />,
  );

/** The editable day, month or year segment of the date. */
const segment = (name: "day" | "month" | "year") =>
  screen.getByRole("spinbutton", { name: new RegExp(`^${name}`, "i") });

describe("DatePickerField", () => {
  it("shows the label and the stored YYYY-MM-DD date in its segments", () => {
    renderField();

    expect(screen.getByText("Started")).toBeInTheDocument();
    expect(segment("year")).toHaveAttribute("aria-valuenow", "2026");
    expect(segment("month")).toHaveAttribute("aria-valuenow", "11");
    expect(segment("day")).toHaveAttribute("aria-valuenow", "18");
  });

  it("reports changes as a YYYY-MM-DD string", async () => {
    const onChange = vi.fn();
    renderField({ onChange });

    await userEvent.click(segment("day"));
    await userEvent.keyboard("{ArrowUp}");

    expect(onChange).toHaveBeenLastCalledWith("2026-11-19");
  });

  it("shows empty segments when the value is null", () => {
    renderField({ value: null });
    expect(segment("day")).not.toHaveAttribute("aria-valuenow");
  });

  it("shows the error message", () => {
    renderField({ errorMessage: "End date can't be before the start date" });
    expect(
      screen.getByText("End date can't be before the start date"),
    ).toBeInTheDocument();
  });
});
