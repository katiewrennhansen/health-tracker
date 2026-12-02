import { zodResolver } from "@hookform/resolvers/zod";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { renderWithForm } from "@/test/renderWithForm";
import { FormNumberField } from "./FormNumberField";

const schema = z.object({
  age: z.number().min(13, "Age must be at least 13").nullable(),
});
type Values = z.infer<typeof schema>;

type TestFormProps = {
  defaultValues: Values;
  onSubmit: (values: Values) => void;
};

/** A one-button form around the field, as a page would use it. */
function TestForm({ defaultValues, onSubmit }: TestFormProps) {
  const { control, handleSubmit } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues,
  });
  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)}>
      <FormNumberField
        control={control}
        name="age"
        label="Age"
        minValue={13}
        maxValue={120}
      />
      <button type="submit">Save</button>
    </form>
  );
}

const ageField = () => screen.getByRole("textbox", { name: "Age" });
const save = () =>
  userEvent.click(screen.getByRole("button", { name: "Save" }));

describe("FormNumberField", () => {
  it("shows the label and the field's value", () => {
    render(<TestForm defaultValues={{ age: 34 }} onSubmit={vi.fn()} />);

    expect(ageField()).toHaveValue("34");
  });

  it("saves what's typed as a number", async () => {
    const onSubmit = vi.fn();
    render(<TestForm defaultValues={{ age: null }} onSubmit={onSubmit} />);

    await userEvent.type(ageField(), "29");
    await userEvent.tab();
    await save();

    expect(onSubmit).toHaveBeenCalledWith({ age: 29 }, expect.anything());
  });

  it("saves a cleared box as null rather than 0", async () => {
    const onSubmit = vi.fn();
    render(<TestForm defaultValues={{ age: 34 }} onSubmit={onSubmit} />);

    await userEvent.clear(ageField());
    await userEvent.tab();
    await save();

    expect(onSubmit).toHaveBeenCalledWith({ age: null }, expect.anything());
  });

  it("shows the field's validation error", async () => {
    const onSubmit = vi.fn();
    render(<TestForm defaultValues={{ age: null }} onSubmit={onSubmit} />);

    await userEvent.type(ageField(), "5");
    await userEvent.tab();
    await save();

    expect(
      await screen.findByText("Age must be at least 13"),
    ).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("shows and edits a different unit than it stores with scale", async () => {
    // Stored as minutes, shown as hours.
    const { onSubmit, save } = renderWithForm(
      z.object({ sleepMinutes: z.int() }),
      { sleepMinutes: 450 },
      (control) => (
        <FormNumberField
          control={control}
          name="sleepMinutes"
          label="Hours slept"
          scale={60}
          step={0.1}
          formatOptions={{ maximumFractionDigits: 1 }}
        />
      ),
    );
    const box = screen.getByRole("textbox", { name: "Hours slept" });
    expect(box).toHaveValue("7.5");

    await userEvent.clear(box);
    await userEvent.type(box, "6.2");
    await userEvent.tab();
    await save();

    expect(onSubmit).toHaveBeenCalledWith({ sleepMinutes: 372 });
  });
});
