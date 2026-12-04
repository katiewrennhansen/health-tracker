import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { renderWithForm } from "@/test/renderWithForm";
import { FormCheckboxField } from "./FormCheckboxField";

describe("FormCheckboxField", () => {
  it("shows the value and saves it toggled", async () => {
    const { onSubmit, save } = renderWithForm(
      z.object({ signOut: z.boolean() }),
      { signOut: true },
      (control) => (
        <FormCheckboxField
          control={control}
          name="signOut"
          label="Sign out of other devices"
        />
      ),
    );
    const checkbox = screen.getByRole("checkbox", {
      name: "Sign out of other devices",
    });
    expect(checkbox).toBeChecked();

    await userEvent.click(checkbox);
    await save();

    expect(onSubmit).toHaveBeenCalledWith({ signOut: false });
  });
});
