import {
  type Illness,
  type IllnessInput,
  type IllnessPatch,
  type IllnessSeverity,
  type IllnessSymptom,
  illnessInputSchema,
  illnessSymptomSchema,
} from "@health-tracker/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import {
  Alert,
  Button,
  type Choice,
  FormChoiceField,
  FormDatePickerField,
  FormMultiSelectField,
  toast,
} from "@/ui";
import { useIllnessesMutations } from "@/queries/useIllnessesMutations";
import { today } from "@/utils/utils";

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

/** Every symptom, in the schema's order, for the dropdown. */
const symptomOptions: readonly Choice<IllnessSymptom>[] =
  illnessSymptomSchema.options.map((value) => ({
    value,
    label: symptomLabels[value],
  }));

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
        <FormDatePickerField
          control={control}
          name="startDate"
          label="Started"
          calendarLabel="Start date"
        />
        <FormDatePickerField
          control={control}
          name="endDate"
          label={
            <>
              Ended{" "}
              <span className="font-normal text-muted">
                (leave empty if still ill)
              </span>
            </>
          }
          calendarLabel="End date"
          emptyAsNull
        />
      </div>

      <FormChoiceField
        control={control}
        name="severity"
        label="Severity"
        options={severityOptions}
      />

      <FormMultiSelectField
        control={control}
        name="symptoms"
        label="Symptoms"
        options={symptomOptions}
        placeholder="Choose symptoms"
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
