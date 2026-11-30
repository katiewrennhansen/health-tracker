import type { Activity } from "@health-tracker/shared";
import { Spinner } from "@heroui/react";
import { useState } from "react";
import { ActivityModal } from "@/components/ActivityModal";
import { ActivitiesTable } from "@/features/History/ActivitiesTable";
import {
  type HistoryView,
  HistoryFilter,
} from "@/features/History/HistoryFilter";
import { InjuriesTable } from "@/features/History/InjuriesTable";
import { useActivities } from "@/queries/useActivities";
import { useInjuries } from "@/queries/useInjuries";

/** History page: a menu to pick what to show (workouts or injuries), then that table. */
export function History() {
  const [view, setView] = useState<HistoryView>("workouts");
  const activities = useActivities();
  const injuries = useInjuries();
  const selected = view === "workouts" ? activities : injuries;

  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState<Activity>();

  const handleCloseActivityModal = () => {
    setActivityModalOpen(false);
  };

  const handleOpenActivityModal = (activity: Activity) => {
    setActivityModalOpen(true);
    setSelectedActivity(activity);
  };

  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">History</h1>
      <p className="text-muted">Everything you've logged, newest first.</p>

      <HistoryFilter value={view} onChange={setView} />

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
      {view === "injuries" && injuries.data && (
        <InjuriesTable injuries={injuries.data} />
      )}

      {activityModalOpen && (
        <ActivityModal
          onClose={handleCloseActivityModal}
          activity={selectedActivity}
        />
      )}
    </section>
  );
}
