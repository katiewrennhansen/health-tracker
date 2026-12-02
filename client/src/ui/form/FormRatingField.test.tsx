import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { renderWithForm } from "@/test/renderWithForm";
import { FormRatingField } from "./FormRatingField";

describe("FormRatingField", () => {
  it("shows the rating and saves a new one", async () => {
    const { onSubmit, save } = renderWithForm(
      z.object({ mood: z.int() }),
      { mood: 3 },
      (control) => (
        <FormRatingField
          control={control}
          name="mood"
          label="Mood"
          lowLabel="Low"
          highLabel="Great"
        />
      ),
    );
    expect(screen.getByRole("radio", { name: "3" })).toBeChecked();

    await userEvent.click(screen.getByRole("radio", { name: "5" }));
    await save();

    expect(onSubmit).toHaveBeenCalledWith({ mood: 5 });
  });
});
