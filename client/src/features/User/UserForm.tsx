import {
  type User,
  type UserInput,
  userInputSchema,
} from "@health-tracker/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useUserMutations } from "@/queries/useUserMutations";
import { Button, FormNumberField, FormTextField, toast } from "@/ui";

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
      <FormTextField
        control={control}
        name="name"
        className="max-w-100"
        label="Name"
        placeholder="Your name"
      />
      <FormNumberField
        control={control}
        name="age"
        label="Age"
        minValue={13}
        maxValue={120}
      />
      <FormNumberField
        control={control}
        name="heightCm"
        label="Height (cm)"
        minValue={50}
        maxValue={272}
        step={0.5}
        formatOptions={{ maximumFractionDigits: 1 }}
      />
      <FormNumberField
        control={control}
        name="weightKg"
        label="Weight (kg)"
        minValue={20}
        maxValue={400}
        step={0.5}
        formatOptions={{ maximumFractionDigits: 1 }}
      />
      <FormTextField
        control={control}
        name="city"
        className="max-w-100"
        label="City"
        placeholder="Your city"
        emptyAsNull
      />
      <FormTextField
        control={control}
        name="state"
        className="max-w-100"
        label="State"
        placeholder="Your state"
        emptyAsNull
      />
      <FormTextField
        control={control}
        name="country"
        className="max-w-100"
        label="Country"
        placeholder="Your country"
        emptyAsNull
      />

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
