import { useUser as useClerkUser } from "@clerk/react";
import {
  type AccountDetails,
  type User,
  type UserInput,
  accountDetailsSchema,
} from "@health-tracker/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useUserMutations } from "@/queries/useUserMutations";
import { Button, FormNumberField, FormTextField, toast } from "@/ui";
import { clerkErrorMessage } from "@/utils/clerkErrors";

const emptyProfile: UserInput = {
  age: null,
  heightCm: null,
  weightKg: null,
  city: null,
  state: null,
  country: null,
};

/** The profile fields of a saved profile, as form values. */
const profileValues = (user: User): UserInput => ({
  age: user.age,
  heightCm: user.heightCm,
  weightKg: user.weightKg,
  city: user.city,
  state: user.state,
  country: user.country,
});

type UserFormProps = {
  /** The saved profile, or null if the user hasn't saved one yet. */
  user: User | null;
  /** The user's name, from Clerk. */
  name: { firstName: string; lastName: string };
  /** Closes the form: after a successful save, or on Cancel. */
  onClose: () => void;
};

/**
 * Name, age, height, weight and location. The name is saved to Clerk (where it lives) and the rest
 * to our database, which creates the profile the first time. If either fails, the form stays open
 * with what was typed and says which part didn't save. Cancel throws away the changes and closes it.
 */
export function UserForm({ user, name, onClose }: UserFormProps) {
  const { user: clerkUser } = useClerkUser();
  const { saveUser } = useUserMutations();
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting, isDirty, dirtyFields },
  } = useForm<AccountDetails>({
    resolver: zodResolver(accountDetailsSchema),
    defaultValues: {
      ...name,
      ...(user ? profileValues(user) : emptyProfile),
    },
  });

  const onSubmit = async (values: AccountDetails) => {
    const { firstName, lastName, ...profile } = values;
    let failed = false;

    if (dirtyFields.firstName || dirtyFields.lastName) {
      try {
        await clerkUser?.update({ firstName, lastName });
      } catch (error) {
        failed = true;
        const message = clerkErrorMessage(error, "Couldn't save your name.");
        if (message) toast.danger(message);
      }
    }

    try {
      await saveUser.mutateAsync(profile);
    } catch {
      failed = true;
      toast.danger("Couldn't save your details. Please try again.");
    }

    if (failed) return;
    toast.success("Account details saved.");
    onClose();
  };

  const cancel = () => {
    reset();
    onClose();
  };

  return (
    <form
      className="flex flex-col gap-6"
      noValidate
      onSubmit={handleSubmit(onSubmit)}
    >
      <div className="sm:flex gap-6">
        <FormTextField
          control={control}
          name="firstName"
          label="First name"
          placeholder="Your first name"
        />
        <FormTextField
          control={control}
          name="lastName"
          label="Last name"
          placeholder="Your last name"
        />
      </div>
      <div className="sm:flex gap-6">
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
      </div>
      <div className="sm:flex gap-6">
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
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onPress={cancel} isDisabled={isSubmitting}>
          Cancel
        </Button>
        {/* A new profile can be saved straight away, e.g. with just the name from sign-up. */}
        <Button
          type="submit"
          isDisabled={isSubmitting || (user !== null && !isDirty)}
          isLoading={isSubmitting}
        >
          Save details
        </Button>
      </div>
    </form>
  );
}
