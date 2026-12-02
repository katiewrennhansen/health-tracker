import {
  type Control,
  Controller,
  type FieldPathByValue,
  type FieldValues,
} from "react-hook-form";
import { RatingField } from "../RatingField";

type FormRatingFieldProps<T extends FieldValues> = {
  control: Control<T>;
  /** A 1–5 rating in the form's values. */
  name: FieldPathByValue<T, number>;
  label: string;
  /** Words under the 1 and the 5, e.g. "None" and "Very sore". */
  lowLabel: string;
  highLabel: string;
};

/** The ui RatingField (a 1–5 rating from five buttons) wired to a react-hook-form field. */
export function FormRatingField<T extends FieldValues>({
  control,
  name,
  ...props
}: FormRatingFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <RatingField {...props} value={field.value} onChange={field.onChange} />
      )}
    />
  );
}
