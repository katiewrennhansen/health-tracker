import { useUser as useClerkUser } from "@clerk/react";
import {
  type AccountDetails,
  type User,
  type UserInput,
  accountDetailsSchema,
} from "@health-tracker/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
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
};

/**
 * Name, age, height, weight and location. The name is saved to Clerk (where it lives) and the rest
 * to our database, which creates the profile the first time. If either fails, the form keeps what
 * was typed and says which part didn't save.
 */
export function UserForm({ user, name }: UserFormProps) {
  const { user: clerkUser } = useClerkUser();
  const { saveUser } = useUserMutations();
  // A profile exists once it's been loaded or saved; until then Save works without any changes.
  const [hasSaved, setHasSaved] = useState(false);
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
    // The saved values become the new baseline, so the form isn't "changed" any more.
    reset(values);
    setHasSaved(true);
    toast.success("Account details saved.");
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
      <div className="flex justify-end">
        {/* A new profile can be saved straight away, e.g. with just the name from sign-up. */}
        <Button
          type="submit"
          isDisabled={isSubmitting || ((user !== null || hasSaved) && !isDirty)}
          isLoading={isSubmitting}
        >
          Save details
        </Button>
      </div>
    </form>
  );
}
