import { zodResolver } from "@hookform/resolvers/zod";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useForm } from "react-hook-form";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { renderWithForm } from "@/test/renderWithForm";
import { FormTextField } from "./FormTextField";

const schema = z.object({
  name: z.string().min(1, "Enter your name"),
  city: z.string().nullable(),
});
type Values = z.infer<typeof schema>;

type TestFormProps = {
  defaultValues: Values;
  onSubmit: (values: Values) => void;
};

/** A one-button form around the two fields, as a page would use them. */
function TestForm({ defaultValues, onSubmit }: TestFormProps) {
  const { control, handleSubmit } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues,
  });
  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)}>
      <FormTextField
        control={control}
        name="name"
        label="Name"
        placeholder="Your name"
      />
      <FormTextField control={control} name="city" label="City" emptyAsNull />
      <button type="submit">Save</button>
    </form>
  );
}

const field = (name: string) => screen.getByRole("textbox", { name });

describe("FormTextField", () => {
  it("shows the label, placeholder and the field's value", () => {
    render(
      <TestForm
        defaultValues={{ name: "Sam", city: null }}
        onSubmit={vi.fn()}
      />,
    );

    expect(field("Name")).toHaveValue("Sam");
    expect(field("Name")).toHaveAttribute("placeholder", "Your name");
    expect(field("City")).toHaveValue("");
  });

  it("saves what's typed", async () => {
    const onSubmit = vi.fn();
    render(
      <TestForm defaultValues={{ name: "", city: null }} onSubmit={onSubmit} />,
    );

    await userEvent.type(field("Name"), "Alex");
    await userEvent.type(field("City"), "Denver");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(onSubmit).toHaveBeenCalledWith(
      { name: "Alex", city: "Denver" },
      expect.anything(),
    );
  });

  it("saves a cleared field as null with emptyAsNull", async () => {
    const onSubmit = vi.fn();
    render(
      <TestForm
        defaultValues={{ name: "Sam", city: "Denver" }}
        onSubmit={onSubmit}
      />,
    );

    await userEvent.clear(field("City"));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(onSubmit).toHaveBeenCalledWith(
      { name: "Sam", city: null },
      expect.anything(),
    );
  });

  it("shows the field's validation error", async () => {
    const onSubmit = vi.fn();
    render(
      <TestForm defaultValues={{ name: "", city: null }} onSubmit={onSubmit} />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Enter your name")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("shows a multi-line box with multiline", async () => {
    const { onSubmit, save } = renderWithForm(
      z.object({ notes: z.string().nullable() }),
      { notes: null },
      (control) => (
        <FormTextField
          control={control}
          name="notes"
          label="Notes"
          multiline
          emptyAsNull
        />
      ),
    );
    const box = screen.getByRole("textbox", { name: "Notes" });
    expect(box.tagName).toBe("TEXTAREA");

    await userEvent.type(box, "Long flight{Enter}Slept badly");
    await save();

    expect(onSubmit).toHaveBeenCalledWith({
      notes: "Long flight\nSlept badly",
    });
  });
});
