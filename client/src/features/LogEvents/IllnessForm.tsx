import {
  type Illness,
  type IllnessInput,
  type IllnessPatch,
  type IllnessSeverity,
  type IllnessSymptom,
  illnessInputSchema,
  illnessSymptomSchema,
} from "@health-tracker/shared";
import { FieldError, Label, ListBox, Select } from "@heroui/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { Alert, Button, toast } from "@/ui";
import { useIllnessesMutations } from "@/queries/useIllnessesMutations";
import { DatePickerField } from "@/ui/DatePickerField";
import { today } from "@/utils/utils";
import { type Choice, ChoiceField } from "@/features/LogEvents/ChoiceField";

const severityOptions: readonly Choice<IllnessSeverity>[] = [
  { value: "mild", label: "Mild", description: "Can do daily things" },
  { value: "moderate", label: "Moderate", description: "Slowed down" },
  { value: "severe", label: "Severe", description: "Mostly resting" },
];

const symptomLabels: Record<IllnessSymptom, string> = {
  fever: "Fever",
  cough: "Cough",
  fatigue: "Fatigue",
  headache: "Headache",
  sore_throat: "Sore throat",
  shortness_of_breath: "Shortness of breath",
  other: "Other",
};

const defaultValues: IllnessInput = {
  startDate: today(),
  endDate: null,
  severity: "mild",
  symptoms: [],
};

type IllnessFormProps = {
  /** The illness to edit; leave out to log a new one. */
  illness?: Illness;
  /** Called after a successful save, e.g. to close the modal the form is in. */
  onSaved?: () => void;
};

/**
 * Logs an illness (when it started and ended, how bad it is, and the symptoms), or edits
 * `illness`, sending only the fields that changed.
 */
export function IllnessForm({ illness, onSaved }: IllnessFormProps) {
  const { createIllness, updateIllness } = useIllnessesMutations();
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting, isSubmitSuccessful, dirtyFields },
  } = useForm<IllnessInput>({
    resolver: zodResolver(illnessInputSchema),
    defaultValues: illness
      ? {
          startDate: illness.startDate,
          endDate: illness.endDate,
          severity: illness.severity,
          symptoms: illness.symptoms,
        }
      : defaultValues,
  });

  const saveChanges = async (existing: Illness, values: IllnessInput) => {
    const patch: IllnessPatch = {};
    if (dirtyFields.startDate) patch.startDate = values.startDate;
    if (dirtyFields.endDate) patch.endDate = values.endDate;
    if (dirtyFields.severity) patch.severity = values.severity;
    if (dirtyFields.symptoms) patch.symptoms = values.symptoms;
    // Nothing changed: there's nothing to send (the API rejects an empty update).
    if (Object.keys(patch).length === 0) return;
    await updateIllness.mutateAsync({ id: existing.id, patch });
  };

  const onSubmit = async (values: IllnessInput) => {
    try {
      if (illness) await saveChanges(illness, values);
      else await createIllness.mutateAsync(values);
      toast.success(illness ? "Illness updated." : "Illness saved.");
      onSaved?.();
    } catch {
      toast.danger("Couldn't save the illness. Please try again.");
    }
  };

  // After logging a new illness, clear the form for the next one (an edit closes its modal instead).
  useEffect(() => {
    if (isSubmitSuccessful && !illness) reset();
  }, [isSubmitSuccessful, illness, reset]);

  return (
    <form
      className="flex flex-col gap-6"
      noValidate
      onSubmit={handleSubmit(onSubmit)}
    >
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
                    (leave empty if still ill)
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

      <Controller
        control={control}
        name="severity"
        render={({ field, fieldState }) => (
          <ChoiceField
            label="Severity"
            options={severityOptions}
            value={field.value}
            onChange={field.onChange}
            errorMessage={fieldState.error?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="symptoms"
        render={({ field, fieldState }) => (
          <Select
            selectionMode="multiple"
            name={field.name}
            value={field.value}
            // Rebuild the list from the known symptoms, so the form only ever holds valid values.
            onChange={(keys) =>
              field.onChange(
                illnessSymptomSchema.options.filter((symptom) =>
                  keys.includes(symptom),
                ),
              )
            }
            onBlur={field.onBlur}
            isInvalid={!!fieldState.error}
            placeholder="Choose symptoms"
          >
            <Label>Symptoms</Label>
            <Select.Trigger>
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                {illnessSymptomSchema.options.map((symptom) => (
                  <ListBox.Item
                    key={symptom}
                    id={symptom}
                    textValue={symptomLabels[symptom]}
                  >
                    {symptomLabels[symptom]}
                    <ListBox.ItemIndicator />
                  </ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
            <FieldError>{fieldState.error?.message}</FieldError>
          </Select>
        )}
      />

      <Alert
        status="accent"
        title="What this changes"
        description="Fever or chest symptoms (cough, shortness of breath) set today's advice to rest until they clear."
      />

      <div className="flex justify-end">
        <Button
          type="submit"
          isDisabled={isSubmitting}
          isLoading={isSubmitting}
        >
          {illness ? "Save changes" : "Save illness"}
        </Button>
      </div>
    </form>
  );
}
