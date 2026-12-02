import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { renderWithForm } from "@/test/renderWithForm";
import { FormScaleField } from "./FormScaleField";

const schema = z.object({ effort: z.int().min(1, "Pick an effort") });

const renderScale = (effort: number) =>
  renderWithForm(schema, { effort }, (control) => (
    <FormScaleField
      control={control}
      name="effort"
      label="Effort"
      min={1}
      max={5}
      lowLabel="Easy"
      highLabel="Hard"
      valueText={(value) => (value > 0 ? `${value} / 5` : undefined)}
    />
  ));

describe("FormScaleField", () => {
  it("shows the value's text and saves a new pick", async () => {
    const { onSubmit, save } = renderScale(2);
    expect(screen.getByText("2 / 5")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("radio", { name: "4" }));
    await save();

    expect(screen.getByText("4 / 5")).toBeInTheDocument();
    expect(onSubmit).toHaveBeenCalledWith({ effort: 4 });
  });

  it("shows the field's validation error", async () => {
    const { onSubmit, save } = renderScale(0);

    await save();

    expect(await screen.findByText("Pick an effort")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
