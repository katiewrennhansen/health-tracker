import type {
  Activity,
  Alcohol,
  Illness,
  Injury,
  Travel,
} from "@health-tracker/shared";
import { Spinner } from "@heroui/react";
import { useQueryStates } from "nuqs";
import { useState } from "react";
import { ActivityModal } from "@/components/ActivityModal";
import { AlcoholModal } from "@/components/AlcoholModal";
import { IllnessModal } from "@/components/IllnessModal";
import { InjuryModal } from "@/components/InjuryModal";
import { TravelModal } from "@/components/TravelModal";
import { ActivitiesTable } from "@/features/History/ActivitiesTable";
import { AlcoholTable } from "@/features/History/AlcoholTable";
import {
  type HistoryView,
  HistoryFilter,
} from "@/features/History/HistoryFilter";
import { IllnessesTable } from "@/features/History/IllnessesTable";
import { InjuriesTable } from "@/features/History/InjuriesTable";
import { TripsTable } from "@/features/History/TripsTable";
import { useActivities } from "@/queries/useActivities";
import { useAlcohol } from "@/queries/useAlcohol";
import { useIllnesses } from "@/queries/useIllnesses";
import { useInjuries } from "@/queries/useInjuries";
import { useTravel } from "@/queries/useTravel";
import { PageHeader } from "@/components/PageHeader";
import { DatePickerField } from "@/ui";
import { parseAsIsoDate } from "@/utils/utils";

/** History page: a menu to pick what to show (workouts, alcohol, illnesses, injuries or trips), then that table. */
export function History() {
  const [view, setView] = useState<HistoryView>("workouts");
  // The workouts date range lives in the URL (?startDate=...&endDate=...), so it survives a reload.
  const [dates, setDates] = useQueryStates({
    startDate: parseAsIsoDate,
    endDate: parseAsIsoDate,
  });
  const activities = useActivities(dates);
  const alcohol = useAlcohol();
  const illnesses = useIllnesses();
  const injuries = useInjuries();
  const trips = useTravel();
  // The query behind the selected table, for its loading and error states.
  const selected = {
    workouts: activities,
    alcohol,
    illnesses,
    injuries,
    trips,
  }[view];

  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState<Activity>();
  // The illness being edited, if any.
  // The alcohol entry being edited, if any.
  const [editingAlcohol, setEditingAlcohol] = useState<Alcohol>();
  const [editingIllness, setEditingIllness] = useState<Illness>();
  // The injury being edited, if any.
  const [editingInjury, setEditingInjury] = useState<Injury>();
  // The trip being edited, if any.
  const [editingTrip, setEditingTrip] = useState<Travel>();

  const handleCloseActivityModal = () => {
    setActivityModalOpen(false);
  };

  const handleOpenActivityModal = (activity: Activity) => {
    setActivityModalOpen(true);
    setSelectedActivity(activity);
  };

  return (
    // One screen tall (minus main's py-6 padding), so the selected table takes the rest of the
    // screen and scrolls inside.
    <section className="flex h-[calc(100dvh-3rem)] flex-col gap-4">
      <PageHeader
        title="History"
        description="Everything you've logged, newest first."
      />

      <HistoryFilter value={view} onChange={setView} />
      {view === "workouts" && (
        <div className="flex flex-wrap gap-3 *:w-44">
          <DatePickerField
            label="From"
            calendarLabel="From date"
            name="startDate"
            value={dates.startDate}
            onChange={(startDate) => void setDates({ startDate })}
            onBlur={() => undefined}
          />
          <DatePickerField
            label="To"
            calendarLabel="To date"
            name="endDate"
            value={dates.endDate}
            onChange={(endDate) => void setDates({ endDate })}
            onBlur={() => undefined}
          />
        </div>
      )}

      {selected.isPending && <Spinner />}
      {selected.error && (
        <p className="text-danger">Unable to load your history.</p>
      )}
      {view === "workouts" && activities.data && (
        <ActivitiesTable
          activities={activities.data}
          handleOpenActivityModal={handleOpenActivityModal}
        />
      )}
      {view === "alcohol" && alcohol.data && (
        <AlcoholTable entries={alcohol.data} onEdit={setEditingAlcohol} />
      )}
      {view === "illnesses" && illnesses.data && (
        <IllnessesTable illnesses={illnesses.data} onEdit={setEditingIllness} />
      )}
      {view === "injuries" && injuries.data && (
        <InjuriesTable injuries={injuries.data} onEdit={setEditingInjury} />
      )}
      {view === "trips" && trips.data && (
        <TripsTable trips={trips.data} onEdit={setEditingTrip} />
      )}

      {activityModalOpen && (
        <ActivityModal
          onClose={handleCloseActivityModal}
          activity={selectedActivity}
        />
      )}
      {editingIllness && (
        <IllnessModal
          illness={editingIllness}
          onClose={() => setEditingIllness(undefined)}
        />
      )}
      {editingInjury && (
        <InjuryModal
          injury={editingInjury}
          onClose={() => setEditingInjury(undefined)}
        />
      )}
      {editingAlcohol && (
        <AlcoholModal
          entry={editingAlcohol}
          onClose={() => setEditingAlcohol(undefined)}
        />
      )}
      {editingTrip && (
        <TravelModal
          trip={editingTrip}
          onClose={() => setEditingTrip(undefined)}
        />
      )}
    </section>
  );
}
