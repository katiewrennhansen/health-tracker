import {
  type CheckIn,
  type CheckInInput,
  type CheckInPatch,
  checkInInputSchema,
} from "@health-tracker/shared";
import { Separator, toast } from "@heroui/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { NumberField } from "@/ui/NumberField";
import { RatingField } from "@/features/CheckIns/RatingField";
import { useCheckInsMutation } from "@/queries/useCheckInsMutations";
import { Button } from "@/ui";
import { today } from "@/utils/utils";
import { clsx } from "clsx";

const defaultValues: CheckInInput = {
  date: today(),
  sleepMinutes: 8 * 60,
  soreness: 3,
  mood: 3,
  energy: 3,
  stress: 3,
};

type CheckInFormProps = {
  checkIn?: CheckIn;
  onSaved?: () => void;
  displayGrid?: boolean;
};

/**
 * The morning check-in: hours slept plus 1–5 ratings for soreness, mood, energy and stress.
 * Creates today's check-in, or edits `checkIn` (sending only the fields that changed).
 */
export function CheckInForm({
  checkIn,
  onSaved,
  displayGrid,
}: CheckInFormProps) {
  const { createCheckin, updateCheckIn } = useCheckInsMutation();
  const {
    control,
    handleSubmit,
    reset,
    formState: { dirtyFields },
  } = useForm<CheckInInput>({
    resolver: zodResolver(checkInInputSchema),
    defaultValues: checkIn
      ? {
          date: checkIn.date,
          sleepMinutes: checkIn.sleepMinutes,
          soreness: checkIn.soreness,
          mood: checkIn.mood,
          energy: checkIn.energy,
          stress: checkIn.stress,
        }
      : defaultValues,
  });

  const saveNew = async (values: CheckInInput) => {
    await createCheckin.mutateAsync({ ...values, date: today() });
    reset(defaultValues);
  };

  const saveChanges = async (existing: CheckIn, values: CheckInInput) => {
    // Send only the fields the user changed; the date stays as it is.
    const patch: CheckInPatch = {};
    if (dirtyFields.sleepMinutes) patch.sleepMinutes = values.sleepMinutes;
    if (dirtyFields.soreness) patch.soreness = values.soreness;
    if (dirtyFields.mood) patch.mood = values.mood;
    if (dirtyFields.energy) patch.energy = values.energy;
    if (dirtyFields.stress) patch.stress = values.stress;
    // Nothing changed: there's nothing to send (the API rejects an empty update).
    if (Object.keys(patch).length === 0) return;
    await updateCheckIn.mutateAsync({ id: existing.id, patch });
  };

  const onSubmit = async (values: CheckInInput) => {
    try {
      if (checkIn) await saveChanges(checkIn, values);
      else await saveNew(values);
      toast.success(checkIn ? "Check-in updated" : "Check-in saved");
      onSaved?.();
    } catch {
      toast.danger("Couldn't save the check-in");
    }
  };

  const isSaving = createCheckin.isPending || updateCheckIn.isPending;

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={handleSubmit(onSubmit)}
    >
      <Controller
        control={control}
        name="sleepMinutes"
        render={({ field, fieldState }) => (
          // Stored as whole minutes; shown and edited as hours, in steps of 0.1 h (6 minutes).
          <NumberField
            name={field.name}
            value={field.value / 60}
            onChange={(hours) => field.onChange(Math.round(hours * 60))}
            onBlur={field.onBlur}
            minValue={0}
            maxValue={24}
            step={0.1}
            formatOptions={{ maximumFractionDigits: 1 }}
            className="flex flex-row flex-wrap items-center justify-between gap-3"
            label="Hours slept last night"
            labelClassName="font-semibold"
            groupClassName="w-34"
            inputClassName="text-center"
            errorMessage={fieldState.error?.message}
          />
        )}
      />

      <Separator />

      <div
        className={clsx(
          displayGrid ? "md:grid grid-cols-2 gap-4" : "flex flex-col gap-4",
        )}
      >
        <Controller
          control={control}
          name="soreness"
          render={({ field }) => (
            <RatingField
              label="Muscle soreness"
              value={field.value}
              onChange={field.onChange}
              lowLabel="None"
              highLabel="Very sore"
            />
          )}
        />
        <Controller
          control={control}
          name="mood"
          render={({ field }) => (
            <RatingField
              label="Mood"
              value={field.value}
              onChange={field.onChange}
              lowLabel="Low"
              highLabel="Great"
            />
          )}
        />
        <Controller
          control={control}
          name="energy"
          render={({ field }) => (
            <RatingField
              label="Energy"
              value={field.value}
              onChange={field.onChange}
              lowLabel="Drained"
              highLabel="Full of energy"
            />
          )}
        />
        <Controller
          control={control}
          name="stress"
          render={({ field }) => (
            <RatingField
              label="Stress"
              value={field.value}
              onChange={field.onChange}
              lowLabel="Low"
              highLabel="High"
            />
          )}
        />
      </div>

      <Separator />

      <div className="flex justify-end">
        <Button type="submit" isDisabled={isSaving} isLoading={isSaving}>
          {checkIn ? "Save changes" : "Save check-in"}
        </Button>
      </div>
    </form>
  );
}
