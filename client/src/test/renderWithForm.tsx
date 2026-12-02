import { zodResolver } from "@hookform/resolvers/zod";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import {
  type Control,
  type DefaultValues,
  type FieldValues,
  useForm,
} from "react-hook-form";
import { vi } from "vitest";
import type { z } from "zod";

/**
 * Renders form fields inside a real react-hook-form form (validated with `schema`) with a Save
 * button, for testing the ui/form components. Returns the submit spy and a `save()` that presses
 * Save; `onSubmit` is called with the form's values only when they pass validation.
 */
export const renderWithForm = <T extends FieldValues>(
  schema: z.ZodType<T, T>,
  // Typed from the schema only, so literal values like "small" don't widen the form's type.
  defaultValues: NoInfer<DefaultValues<T>>,
  fields: (control: Control<T>) => ReactNode,
) => {
  const onSubmit = vi.fn<(values: T) => void>();

  function TestForm() {
    const { control, handleSubmit } = useForm<T>({
      resolver: zodResolver(schema),
      defaultValues,
    });
    return (
      <form noValidate onSubmit={handleSubmit((values) => onSubmit(values))}>
        {fields(control)}
        <button type="submit">Save</button>
      </form>
    );
  }

  render(<TestForm />);
  return {
    onSubmit,
    save: () => userEvent.click(screen.getByRole("button", { name: "Save" })),
  };
};
