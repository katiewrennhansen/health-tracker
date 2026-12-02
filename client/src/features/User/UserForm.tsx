import {
  type User,
  type UserInput,
  userInputSchema,
} from "@health-tracker/shared";
import { FieldError, Input, Label, TextField } from "@heroui/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { useUserMutations } from "@/queries/useUserMutations";
import { Button, NumberField, toast } from "@/ui";

/** NumberField reports an empty box as NaN; the form stores that as `null` ("not given"). */
const toNullable = (value: number) => (Number.isNaN(value) ? null : value);

/** An empty (or blank) text box is stored as `null` ("not given"), like the number boxes. */
const toNullableText = (value: string) => (value.trim() === "" ? null : value);

/** The optional location fields, in the order they're shown. */
const locationFields = [
  { name: "city", label: "City", placeholder: "Your city" },
  { name: "state", label: "State", placeholder: "Your state" },
  { name: "country", label: "Country", placeholder: "Your country" },
] as const;

const emptyProfile: UserInput = {
  name: "",
  age: null,
  heightCm: null,
  weightKg: null,
  city: null,
  state: null,
  country: null,
};

type UserFormProps = {
  /** The saved profile, or null if the user hasn't saved one yet. */
  user: User | null;
};

/** Name, age, height, weight and location. Saving creates the profile the first time, then updates it. */
export function UserForm({ user }: UserFormProps) {
  const { saveUser } = useUserMutations();
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting, isDirty },
  } = useForm<UserInput>({
    resolver: zodResolver(userInputSchema),
    defaultValues: user
      ? {
          name: user.name,
          age: user.age,
          heightCm: user.heightCm,
          weightKg: user.weightKg,
          city: user.city,
          state: user.state,
          country: user.country,
        }
      : emptyProfile,
  });

  const onSubmit = async (values: UserInput) => {
    try {
      const saved = await saveUser.mutateAsync(values);
      // The saved values become the new baseline, so the form isn't "changed" any more.
      reset({
        name: saved.name,
        age: saved.age,
        heightCm: saved.heightCm,
        weightKg: saved.weightKg,
        city: saved.city,
        state: saved.state,
        country: saved.country,
      });
      toast.success("Account details saved.");
    } catch {
      toast.danger("Couldn't save your details. Please try again.");
    }
  };

  return (
    <form
      className="flex flex-col gap-6"
      noValidate
      onSubmit={handleSubmit(onSubmit)}
    >
      <Controller
        control={control}
        name="name"
        render={({ field, fieldState }) => (
          <TextField
            name={field.name}
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            isInvalid={!!fieldState.error}
            className="max-w-100"
          >
            <Label>Name</Label>
            <Input placeholder="Your name" />
            <FieldError>{fieldState.error?.message}</FieldError>
          </TextField>
        )}
      />

      <Controller
        control={control}
        name="age"
        render={({ field, fieldState }) => (
          <NumberField
            name={field.name}
            value={field.value ?? NaN}
            onChange={(value) => field.onChange(toNullable(value))}
            onBlur={field.onBlur}
            minValue={13}
            maxValue={120}
            label="Age"
            errorMessage={fieldState.error?.message}
            groupClassName="w-42"
            inputClassName="text-center"
          />
        )}
      />
      <Controller
        control={control}
        name="heightCm"
        render={({ field, fieldState }) => (
          <NumberField
            name={field.name}
            value={field.value ?? NaN}
            onChange={(value) => field.onChange(toNullable(value))}
            onBlur={field.onBlur}
            minValue={50}
            maxValue={272}
            step={0.5}
            formatOptions={{ maximumFractionDigits: 1 }}
            label="Height (cm)"
            errorMessage={fieldState.error?.message}
            groupClassName="w-42"
            inputClassName="text-center"
          />
        )}
      />
      <Controller
        control={control}
        name="weightKg"
        render={({ field, fieldState }) => (
          <NumberField
            name={field.name}
            value={field.value ?? NaN}
            onChange={(value) => field.onChange(toNullable(value))}
            onBlur={field.onBlur}
            minValue={20}
            maxValue={400}
            step={0.5}
            formatOptions={{ maximumFractionDigits: 1 }}
            label="Weight (kg)"
            errorMessage={fieldState.error?.message}
            groupClassName="w-42"
            inputClassName="text-center"
          />
        )}
      />

      {locationFields.map(({ name, label, placeholder }) => (
        <Controller
          key={name}
          control={control}
          name={name}
          render={({ field, fieldState }) => (
            <TextField
              name={field.name}
              value={field.value ?? ""}
              onChange={(value) => field.onChange(toNullableText(value))}
              onBlur={field.onBlur}
              isInvalid={!!fieldState.error}
              className="max-w-100"
            >
              <Label>{label}</Label>
              <Input placeholder={placeholder} />
              <FieldError>{fieldState.error?.message}</FieldError>
            </TextField>
          )}
        />
      ))}

      <div className="flex justify-end">
        <Button
          type="submit"
          isDisabled={isSubmitting || !isDirty}
          isLoading={isSubmitting}
        >
          Save details
        </Button>
      </div>
    </form>
  );
}
