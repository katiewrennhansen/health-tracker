import type { ReactNode } from "react";
import {
  type Control,
  Controller,
  type FieldPathByValue,
  type FieldValues,
} from "react-hook-form";
import { DatePickerField } from "../DatePickerField";

type FormDatePickerFieldProps<T extends FieldValues> = {
  control: Control<T>;
  /** A `YYYY-MM-DD` date in the form's values (`string`, or `string | null` with `emptyAsNull`). */
  name: FieldPathByValue<T, string | null>;
  label: ReactNode;
  /** Text read out for the calendar popup, e.g. "Start date". */
  calendarLabel: string;
  /** Store a cleared date as `null` instead of `""`, for optional dates like an end date. */
  emptyAsNull?: boolean;
};

/**
 * The ui DatePickerField wired to a react-hook-form field: its value, changes, blur and
 * validation error.
 */
export function FormDatePickerField<T extends FieldValues>({
  control,
  name,
  label,
  calendarLabel,
  emptyAsNull = false,
}: FormDatePickerFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <DatePickerField
          label={label}
          calendarLabel={calendarLabel}
          name={field.name}
          value={field.value}
          onChange={(date) => field.onChange(date ?? (emptyAsNull ? null : ""))}
          onBlur={field.onBlur}
          errorMessage={fieldState.error?.message}
        />
      )}
    />
  );
}
