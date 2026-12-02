import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { renderWithForm } from "@/test/renderWithForm";
import { daysAgo } from "@/utils/utils";
import { FormWhenField } from "./FormWhenField";

describe("FormWhenField", () => {
  it("saves the date of the shortcut picked", async () => {
    const { onSubmit, save } = renderWithForm(
      z.object({ date: z.iso.date() }),
      { date: daysAgo(0) },
      (control) => (
        <FormWhenField
          control={control}
          name="date"
          label="When"
          shortcuts={[
            { label: "Today", daysAgo: 0 },
            { label: "Yesterday", daysAgo: 1 },
          ]}
        />
      ),
    );
    expect(screen.getByRole("radio", { name: "Today" })).toBeChecked();

    await userEvent.click(screen.getByRole("radio", { name: "Yesterday" }));
    await save();

    expect(onSubmit).toHaveBeenCalledWith({ date: daysAgo(1) });
  });
});
