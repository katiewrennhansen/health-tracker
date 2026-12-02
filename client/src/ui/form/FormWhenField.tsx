import {
  type Control,
  Controller,
  type FieldPathByValue,
  type FieldValues,
} from "react-hook-form";
import { type DateShortcut, WhenField } from "../WhenField";

type FormWhenFieldProps<T extends FieldValues> = {
  control: Control<T>;
  /** A `YYYY-MM-DD` date in the form's values. */
  name: FieldPathByValue<T, string>;
  label: string;
  /** Quick picks shown as buttons, e.g. Today and Yesterday. "Pick a date" is always added. */
  shortcuts: readonly DateShortcut[];
};

/**
 * The ui WhenField (shortcut buttons or a date picker) wired to a react-hook-form field: its
 * value, changes, blur and validation error.
 */
export function FormWhenField<T extends FieldValues>({
  control,
  name,
  label,
  shortcuts,
}: FormWhenFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <WhenField
          label={label}
          shortcuts={shortcuts}
          name={field.name}
          value={field.value}
          onChange={field.onChange}
          onBlur={field.onBlur}
          errorMessage={fieldState.error?.message}
        />
      )}
    />
  );
}
