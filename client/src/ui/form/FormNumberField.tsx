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
  /**
   * Stored units per shown unit, when the form stores a different unit than it shows. E.g. `60`
   * for a value stored as whole minutes but shown and edited as hours. The stored value is rounded.
   */
  scale?: number;
};

/**
 * The ui NumberField wired to a react-hook-form field: its value, changes, blur and validation
 * error. An empty box is stored as `null`. Takes every other NumberField prop (`label`,
 * `minValue`, `step`, `formatOptions`, ...).
 */
export function FormNumberField<T extends FieldValues>({
  control,
  name,
  scale = 1,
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
          value={field.value === null ? NaN : field.value / scale}
          // NumberField reports an empty box as NaN; the form stores that as `null` ("not given").
          onChange={(value) =>
            field.onChange(
              Number.isNaN(value)
                ? null
                : scale === 1
                  ? value
                  : Math.round(value * scale),
            )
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
