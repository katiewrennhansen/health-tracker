import {
  type Control,
  Controller,
  type FieldPathByValue,
  type FieldValues,
} from "react-hook-form";
import { ScaleField } from "../ScaleField";

type FormScaleFieldProps<T extends FieldValues> = {
  control: Control<T>;
  /** A number field in the form's values. */
  name: FieldPathByValue<T, number>;
  label: string;
  min: number;
  max: number;
  /** Words under the lowest and highest buttons, e.g. "Very easy" and "All out". */
  lowLabel: string;
  highLabel: string;
  /** Text on the right of the label for the current value, e.g. `(v) => \`${v} / 10\``. */
  valueText?: (value: number) => string | undefined;
};

/**
 * The ui ScaleField (a number picked from a row of buttons) wired to a react-hook-form field: its
 * value, changes and validation error.
 */
export function FormScaleField<T extends FieldValues>({
  control,
  name,
  valueText,
  ...props
}: FormScaleFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <ScaleField
          {...props}
          value={field.value}
          onChange={field.onChange}
          valueText={valueText?.(field.value)}
          errorMessage={fieldState.error?.message}
        />
      )}
    />
  );
}
