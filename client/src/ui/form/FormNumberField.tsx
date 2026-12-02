import type { ComponentProps } from "react";
import {
  type Control,
  Controller,
  type FieldPathByValue,
  type FieldValues,
} from "react-hook-form";
import { NumberField } from "../NumberField";

type FormNumberFieldProps<T extends FieldValues> = Omit<
  ComponentProps<typeof NumberField>,
  "name" | "value" | "onChange" | "onBlur" | "errorMessage"
> & {
  control: Control<T>;
  /** A number field in the form's values (`number`, or `number | null` for optional ones). */
  name: FieldPathByValue<T, number | null>;
};

/**
 * The ui NumberField wired to a react-hook-form field: its value, changes, blur and validation
 * error. An empty box is stored as `null`. Takes every other NumberField prop (`label`,
 * `minValue`, `step`, `formatOptions`, ...).
 */
export function FormNumberField<T extends FieldValues>({
  control,
  name,
  groupClassName = "w-42",
  inputClassName = "text-center",
  ...props
}: FormNumberFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <NumberField
          {...props}
          name={field.name}
          // `name` only accepts number fields; NumberField shows NaN as an empty box.
          value={field.value ?? NaN}
          // NumberField reports an empty box as NaN; the form stores that as `null` ("not given").
          onChange={(value) =>
            field.onChange(Number.isNaN(value) ? null : value)
          }
          onBlur={field.onBlur}
          errorMessage={fieldState.error?.message}
          groupClassName={groupClassName}
          inputClassName={inputClassName}
        />
      )}
    />
  );
}
