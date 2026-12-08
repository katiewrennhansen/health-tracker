import { FieldError, Input, Label, TextArea, TextField } from "@heroui/react";
import type { ReactNode } from "react";
import {
  type Control,
  Controller,
  type FieldPathByValue,
  type FieldValues,
} from "react-hook-form";

type FormTextFieldProps<T extends FieldValues> = {
  control: Control<T>;
  /** A text field in the form's values (`string`, or `string | null` with `emptyAsNull`). */
  name: FieldPathByValue<T, string | null>;
  label: ReactNode;
  placeholder?: string;
  /** Store an empty (or blank) box as `null` instead of `""`, for optional fields. */
  emptyAsNull?: boolean;
  /** A multi-line box (TextArea) instead of a single line, e.g. for notes. */
  multiline?: boolean;
  /** The kind of single-line box, e.g. "password" to hide what's typed. */
  type?: "text" | "email" | "password";
  /** Hint for the browser's autofill and password manager, e.g. "new-password". */
  autoComplete?: string;
  className?: string;
};

/**
 * A HeroUI text field wired to a react-hook-form field: its value, changes, blur and validation
 * error. Pass the form's `control` and the field's `name`.
 */
export function FormTextField<T extends FieldValues>({
  control,
  name,
  label,
  placeholder,
  emptyAsNull = false,
  multiline = false,
  type = "text",
  autoComplete,
  className,
}: FormTextFieldProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <TextField
          name={field.name}
          // `name` only accepts text fields, so the value is a string (or null when empty).
          value={field.value ?? ""}
          onChange={(value) =>
            field.onChange(emptyAsNull && value.trim() === "" ? null : value)
          }
          onBlur={field.onBlur}
          isInvalid={!!fieldState.error}
          type={type}
          autoComplete={autoComplete}
          className={className}
        >
          <Label>{label}</Label>
          {multiline ? (
            <TextArea
              placeholder={placeholder}
              className="border-1 border-gray-300 rounded-sm"
            />
          ) : (
            <Input
              placeholder={placeholder}
              className="border-1 border-gray-300 rounded-sm"
            />
          )}
          <FieldError>{fieldState.error?.message}</FieldError>
        </TextField>
      )}
    />
  );
}
