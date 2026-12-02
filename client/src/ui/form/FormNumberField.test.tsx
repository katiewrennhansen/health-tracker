import { zodResolver } from "@hookform/resolvers/zod";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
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
});
