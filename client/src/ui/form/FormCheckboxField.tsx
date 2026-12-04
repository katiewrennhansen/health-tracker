import { Checkbox, Label } from "@heroui/react";
import type { ReactNode } from "react";
import {
  type Control,
  Controller,
  type FieldPathByValue,
  type FieldValues,
} from "react-hook-form";

type FormCheckboxFieldProps<T extends FieldValues> = {
  control: Control<T>;
  /** A true/false field in the form's values. */
  name: FieldPathByValue<T, boolean>;
  label: ReactNode;
};

/** A HeroUI checkbox wired to a react-hook-form true/false field. */
export function FormCheckboxField<T extends FieldValues>({
  control,
  name,
  label,
}: FormCheckboxFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Checkbox
          name={field.name}
          isSelected={field.value}
          onChange={field.onChange}
          onBlur={field.onBlur}
        >
          <Checkbox.Content>
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            <Label>{label}</Label>
          </Checkbox.Content>
        </Checkbox>
      )}
    />
  );
}
