import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { renderWithForm } from "@/test/renderWithForm";
import { FormMultiSelectField } from "./FormMultiSelectField";

const options = [
  { value: "fever", label: "Fever" },
  { value: "cough", label: "Cough" },
  { value: "fatigue", label: "Fatigue" },
] as const;
const schema = z.object({
  symptoms: z
    .array(z.enum(["fever", "cough", "fatigue"]))
    .min(1, "Pick at least one symptom"),
});

const renderSelect = () =>
  renderWithForm(schema, { symptoms: [] }, (control) => (
    <FormMultiSelectField
      control={control}
      name="symptoms"
      label="Symptoms"
      options={options}
      placeholder="Choose symptoms"
    />
  ));

describe("FormMultiSelectField", () => {
  it("saves the options picked, in the options' order", async () => {
    const { onSubmit, save } = renderSelect();

    await userEvent.click(screen.getByRole("button", { name: /symptoms/i }));
    await userEvent.click(
      await screen.findByRole("option", { name: "Fatigue" }),
    );
    await userEvent.click(await screen.findByRole("option", { name: "Fever" }));
    await userEvent.keyboard("{Escape}");
    await save();

    expect(onSubmit).toHaveBeenCalledWith({ symptoms: ["fever", "fatigue"] });
  });

  it("shows the field's validation error", async () => {
    const { onSubmit, save } = renderSelect();

    await save();

    expect(
      await screen.findByText("Pick at least one symptom"),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
