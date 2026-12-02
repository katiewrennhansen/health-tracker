import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { renderWithForm } from "@/test/renderWithForm";
import { FormDatePickerField } from "./FormDatePickerField";

const schema = z.object({
  startDate: z.iso.date({ error: "Pick a start date" }),
  endDate: z.iso.date().nullable(),
});

/** The day segment of the first (0) or second (1) date picker. */
const daySegment = (index: 0 | 1) =>
  screen.getAllByRole("spinbutton", { name: /^day/i })[index] as HTMLElement;

const renderDates = (startDate: string, endDate: string | null) =>
  renderWithForm(schema, { startDate, endDate }, (control) => (
    <>
      <FormDatePickerField
        control={control}
        name="startDate"
        label="Started"
        calendarLabel="Start date"
      />
      <FormDatePickerField
        control={control}
        name="endDate"
        label="Ended"
        calendarLabel="End date"
        emptyAsNull
      />
    </>
  ));

describe("FormDatePickerField", () => {
  it("shows the dates and saves a changed one as YYYY-MM-DD", async () => {
    const { onSubmit, save } = renderDates("2026-11-18", null);
    expect(daySegment(0)).toHaveAttribute("aria-valuenow", "18");
    expect(daySegment(1)).not.toHaveAttribute("aria-valuenow");

    await userEvent.click(daySegment(0));
    await userEvent.keyboard("{ArrowUp}");
    await save();

    expect(onSubmit).toHaveBeenCalledWith({
      startDate: "2026-11-19",
      endDate: null,
    });
  });

  it("shows the field's validation error", async () => {
    const { onSubmit, save } = renderDates("", null);

    await save();

    expect(await screen.findByText("Pick a start date")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
