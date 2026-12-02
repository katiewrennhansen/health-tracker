import {
  type Control,
  Controller,
  type FieldPathByValue,
  type FieldValues,
} from "react-hook-form";
import { type Choice, ChoiceField } from "../ChoiceField";

type FormChoiceFieldProps<T extends FieldValues, V extends string> = {
  control: Control<T>;
  /** A field holding one of the options' values. */
  name: FieldPathByValue<T, V>;
  label: string;
  options: readonly Choice<V>[];
  /** Stretch the buttons to fill the row (default). Set false for wrapping pills. */
  fullWidth?: boolean;
};

/**
 * The ui ChoiceField (pick one from a row of buttons) wired to a react-hook-form field: its value,
 * changes and validation error.
 */
export function FormChoiceField<T extends FieldValues, V extends string>({
  control,
  name,
  label,
  options,
  fullWidth,
}: FormChoiceFieldProps<T, V>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <ChoiceField
          label={label}
          options={options}
          value={field.value}
          onChange={field.onChange}
          fullWidth={fullWidth}
          errorMessage={fieldState.error?.message}
        />
      )}
    />
  );
}
