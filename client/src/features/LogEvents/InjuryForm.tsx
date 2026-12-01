import {
  type BodyArea,
  type Injury,
  type InjuryInput,
  type InjuryPatch,
  injuryInputSchema,
} from "@health-tracker/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { type Choice, ChoiceField } from "@/features/LogEvents/ChoiceField";
import { ScaleField } from "@/components/ScaleField";
import { useInjuriesMutations } from "@/queries/useInjuriesMutations";
import { Alert, Button, toast } from "@/ui";
import { DatePickerField } from "@/ui/DatePickerField";
import { today } from "@/utils/utils";

const bodyAreaOptions: readonly Choice<BodyArea>[] = [
  { value: "neck", label: "Neck" },
  { value: "shoulder", label: "Shoulder" },
  { value: "back", label: "Back" },
  { value: "hip", label: "Hip" },
  { value: "knee", label: "Knee" },
  { value: "ankle", label: "Ankle" },
  { value: "foot", label: "Foot" },
  { value: "wrist", label: "Wrist" },
  { value: "other", label: "Other" },
];

type InjuryFormProps = {
  /** The injury to edit; leave out to log a new one. */
  injury?: Injury;
  /** Called after a successful save, e.g. to close the modal the form is in. */
  onSaved?: () => void;
};

/**
 * Logs an injury (where it is, how bad it is, and when it started and ended), or edits `injury`,
 * sending only the fields that changed.
 */
export function InjuryForm({ injury, onSaved }: InjuryFormProps) {
  const { createInjury, updateInjury } = useInjuriesMutations();
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting, isSubmitSuccessful, dirtyFields },
  } = useForm<InjuryInput>({
    resolver: zodResolver(injuryInputSchema),
    defaultValues: injury
      ? {
          startDate: injury.startDate,
          endDate: injury.endDate,
          bodyArea: injury.bodyArea,
          severity: injury.severity,
        }
      : // No body area is picked to start with, so the user has to choose one.
        { startDate: today(), endDate: null, severity: 3 },
  });

  const saveChanges = async (existing: Injury, values: InjuryInput) => {
    const patch: InjuryPatch = {};
    if (dirtyFields.startDate) patch.startDate = values.startDate;
    if (dirtyFields.endDate) patch.endDate = values.endDate;
    if (dirtyFields.bodyArea) patch.bodyArea = values.bodyArea;
    if (dirtyFields.severity) patch.severity = values.severity;
    // Nothing changed: there's nothing to send (the API rejects an empty update).
    if (Object.keys(patch).length === 0) return;
    await updateInjury.mutateAsync({ id: existing.id, patch });
  };

  const onSubmit = async (values: InjuryInput) => {
    try {
      if (injury) await saveChanges(injury, values);
      else await createInjury.mutateAsync(values);
      toast.success(injury ? "Injury updated." : "Injury saved.");
      onSaved?.();
    } catch {
      toast.danger("Couldn't save the injury. Please try again.");
    }
  };

  // After logging a new injury, clear the form for the next one (an edit closes its modal instead).
  useEffect(() => {
    if (isSubmitSuccessful && !injury) reset();
  }, [isSubmitSuccessful, injury, reset]);

  return (
    <form
      className="flex flex-col gap-6"
      noValidate
      onSubmit={handleSubmit(onSubmit)}
    >
      <Controller
        control={control}
        name="bodyArea"
        render={({ field, fieldState }) => (
          <ChoiceField
            label="Where"
            options={bodyAreaOptions}
            value={field.value}
            onChange={field.onChange}
            fullWidth={false}
            errorMessage={fieldState.error?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="severity"
        render={({ field, fieldState }) => (
          <ScaleField
            label="Severity"
            min={1}
            max={10}
            value={field.value}
            onChange={field.onChange}
            lowLabel="1 · Barely noticeable"
            highLabel="10 · Can't train"
            valueText={`${field.value} / 10`}
            errorMessage={fieldState.error?.message}
          />
        )}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Controller
          control={control}
          name="startDate"
          render={({ field, fieldState }) => (
            <DatePickerField
              label="Started"
              calendarLabel="Start date"
              name={field.name}
              value={field.value}
              onChange={(value) => field.onChange(value ?? "")}
              onBlur={field.onBlur}
              errorMessage={fieldState.error?.message}
            />
          )}
        />
        <Controller
          control={control}
          name="endDate"
          render={({ field, fieldState }) => (
            <DatePickerField
              label={
                <>
                  Ended{" "}
                  <span className="font-normal text-muted">
                    (leave empty if still injured)
                  </span>
                </>
              }
              calendarLabel="End date"
              name={field.name}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              errorMessage={fieldState.error?.message}
            />
          )}
        />
      </div>

      <Alert
        status="accent"
        title="What this changes"
        description="While an injury is active, it lowers today's readiness until it heals."
      />

      <div className="flex justify-end">
        <Button
          type="submit"
          isDisabled={isSubmitting}
          isLoading={isSubmitting}
        >
          {injury ? "Save changes" : "Save injury"}
        </Button>
      </div>
    </form>
  );
}
