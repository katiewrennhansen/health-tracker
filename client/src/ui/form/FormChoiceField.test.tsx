import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { renderWithForm } from "@/test/renderWithForm";
import { FormChoiceField } from "./FormChoiceField";

const schema = z.object({ size: z.enum(["small", "large"]) });
const options = [
  { value: "small", label: "Small" },
  { value: "large", label: "Large" },
] as const;

describe("FormChoiceField", () => {
  it("shows the selected option and saves a new pick", async () => {
    const { onSubmit, save } = renderWithForm(
      schema,
      { size: "small" },
      (control) => (
        <FormChoiceField
          control={control}
          name="size"
          label="Size"
          options={options}
        />
      ),
    );
    expect(screen.getByRole("radio", { name: "Small" })).toBeChecked();

    await userEvent.click(screen.getByRole("radio", { name: "Large" }));
    await save();

    expect(onSubmit).toHaveBeenCalledWith({ size: "large" });
  });

  it("shows the field's validation error", async () => {
    const { onSubmit, save } = renderWithForm(
      z.object({ size: z.enum(["small", "large"], { error: "Pick a size" }) }),
      {},
      (control) => (
        <FormChoiceField
          control={control}
          name="size"
          label="Size"
          options={options}
        />
      ),
    );

    await save();

    expect(await screen.findByText("Pick a size")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
