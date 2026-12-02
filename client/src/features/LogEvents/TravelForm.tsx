import {
  type Travel,
  type TravelInput,
  type TravelPatch,
  travelInputSchema,
} from "@health-tracker/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import {
  Alert,
  Button,
  FormDatePickerField,
  FormNumberField,
  FormTextField,
  toast,
} from "@/ui";
import { today } from "@/utils/utils";
import { useTravelMutations } from "@/queries/useTravelMutations";

type TravelFormProps = {
  /** The trip to edit; leave out to log a new one. */
  trip?: Travel;
  /** Called after a successful save, e.g. to close the modal the form is in. */
  onSaved?: () => void;
};

/**
 * Logs a trip (where, when, and the altitude and time zone change that affect training), or edits
 * `trip`, sending only the fields that changed.
 */
export function TravelForm({ trip, onSaved }: TravelFormProps) {
  const { createTravel, updateTravel } = useTravelMutations();
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting, isSubmitSuccessful, dirtyFields },
  } = useForm<TravelInput>({
    resolver: zodResolver(travelInputSchema),
    defaultValues: trip
      ? {
          startDate: trip.startDate,
          endDate: trip.endDate,
          destination: trip.destination,
          altitudeM: trip.altitudeM,
          timeZoneShift: trip.timeZoneShift,
          notes: trip.notes,
        }
      : {
          startDate: today(),
          endDate: null,
          destination: "",
          altitudeM: null,
          timeZoneShift: null,
          notes: null,
        },
  });

  const saveChanges = async (existing: Travel, values: TravelInput) => {
    const patch: TravelPatch = {};
    if (dirtyFields.startDate) patch.startDate = values.startDate;
    if (dirtyFields.endDate) patch.endDate = values.endDate;
    if (dirtyFields.destination) patch.destination = values.destination;
    if (dirtyFields.altitudeM) patch.altitudeM = values.altitudeM;
    if (dirtyFields.timeZoneShift) patch.timeZoneShift = values.timeZoneShift;
    if (dirtyFields.notes) patch.notes = values.notes;
    // Nothing changed: there's nothing to send (the API rejects an empty update).
    if (Object.keys(patch).length === 0) return;
    await updateTravel.mutateAsync({ id: existing.id, patch });
  };

  const onSubmit = async (values: TravelInput) => {
    try {
      if (trip) await saveChanges(trip, values);
      else await createTravel.mutateAsync(values);
      toast.success(trip ? "Trip updated." : "Trip saved.");
      onSaved?.();
    } catch {
      toast.danger("Couldn't save the trip. Please try again.");
    }
  };

  // After logging a new trip, clear the form for the next one (an edit closes its modal instead).
  useEffect(() => {
    if (isSubmitSuccessful && !trip) reset();
  }, [isSubmitSuccessful, trip, reset]);

  return (
    <form
      className="flex flex-col gap-6"
      noValidate
      onSubmit={handleSubmit(onSubmit)}
    >
      <FormTextField
        control={control}
        name="destination"
        label="Where to?"
        placeholder="e.g. Denver"
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <FormDatePickerField
          control={control}
          name="startDate"
          label="Leaving"
          calendarLabel="Leaving date"
        />
        <FormDatePickerField
          control={control}
          name="endDate"
          label={
            <>
              Back{" "}
              <span className="font-normal text-muted">
                (leave empty if still away)
              </span>
            </>
          }
          calendarLabel="Return date"
          emptyAsNull
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormNumberField
          control={control}
          name="altitudeM"
          step={100}
          label={
            <>
              Altitude (m){" "}
              <span className="font-normal text-muted">(optional)</span>
            </>
          }
          groupClassName="w-46"
        />
        <FormNumberField
          control={control}
          name="timeZoneShift"
          // Show a "+" on eastward shifts, e.g. "+5".
          formatOptions={{ signDisplay: "exceptZero" }}
          label={
            <>
              Time zone (+/- hours){" "}
              <span className="font-normal text-muted">(optional)</span>
            </>
          }
          groupClassName="w-46"
        />
      </div>

      <FormTextField
        control={control}
        name="notes"
        label={
          <>
            Notes <span className="font-normal text-muted">(optional)</span>
          </>
        }
        placeholder="Anything that might affect training?"
        multiline
        emptyAsNull
      />

      <Alert
        status="accent"
        title="What this changes"
        description="High altitude (above about 1,500 m) and big time zone changes lower readiness for a few days, so the advice eases off while you adjust."
      />

      <div className="flex justify-end">
        <Button
          type="submit"
          isDisabled={isSubmitting}
          isLoading={isSubmitting}
        >
          {trip ? "Save changes" : "Save trip"}
        </Button>
      </div>
    </form>
  );
}
