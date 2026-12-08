import { FieldError, Label, ListBox, Select } from "@heroui/react";
import {
  type Control,
  Controller,
  type FieldPathByValue,
  type FieldValues,
} from "react-hook-form";
import type { Choice } from "../ChoiceField";

type FormMultiSelectFieldProps<T extends FieldValues, V extends string> = {
  control: Control<T>;
  /** A field holding a list of the options' values. */
  name: FieldPathByValue<T, V[]>;
  label: string;
  options: readonly Choice<V>[];
  placeholder?: string;
};

/**
 * A HeroUI multi-select dropdown wired to a react-hook-form field holding a list of values: its
 * value, changes, blur and validation error. The list keeps the options' order.
 */
export function FormMultiSelectField<T extends FieldValues, V extends string>({
  control,
  name,
  label,
  options,
  placeholder,
}: FormMultiSelectFieldProps<T, V>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Select<object, "multiple">
          selectionMode="multiple"
          name={field.name}
          value={field.value}
          // Rebuild the list from the options, so the form only ever holds valid values.
          onChange={(keys) =>
            field.onChange(
              options
                .filter((option) => keys.includes(option.value))
                .map((option) => option.value),
            )
          }
          onBlur={field.onBlur}
          isInvalid={!!fieldState.error}
          placeholder={placeholder}
        >
          <Label>{label}</Label>
          <Select.Trigger className="border-1 border-gray-300 rounded-sm">
            <Select.Value />
            <Select.Indicator />
          </Select.Trigger>
          <Select.Popover>
            <ListBox>
              {options.map((option) => (
                <ListBox.Item
                  key={option.value}
                  id={option.value}
                  textValue={option.label}
                >
                  {option.label}
                  <ListBox.ItemIndicator />
                </ListBox.Item>
              ))}
            </ListBox>
          </Select.Popover>
          <FieldError>{fieldState.error?.message}</FieldError>
        </Select>
      )}
    />
  );
}
