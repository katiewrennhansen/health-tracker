import type {
  Activity,
  Alcohol,
  Illness,
  Injury,
  Travel,
} from "@health-tracker/shared";
import { PlusIcon } from "@heroicons/react/24/outline";
import { format } from "date-fns";
import { useState } from "react";
import { useNavigate } from "react-router";
import { ActivityModal } from "@/components/ActivityModal";
import { AlcoholModal } from "@/components/AlcoholModal";
import { IllnessModal } from "@/components/IllnessModal";
import { InjuryModal } from "@/components/InjuryModal";
import { TravelModal } from "@/components/TravelModal";
import { DayEntryRow } from "@/features/Today/DayEntryRow";
import { useActivities } from "@/queries/useActivities";
import { useAlcohol } from "@/queries/useAlcohol";
import { useIllnesses } from "@/queries/useIllnesses";
import { useInjuries } from "@/queries/useInjuries";
import { useTravel } from "@/queries/useTravel";
import { useCheckIns } from "@/queries/useCheckIns";
import { Button, Card, DaySummarySkeleton } from "@/ui";
import { dayOf } from "@/utils/daySummaryUtils";
import { capitalize, hours, today } from "@/utils/utils";

const dateFilters = {
  startDate: today(),
  endDate: today(),
};

/** The entry whose edit modal is open: its kind and the record to edit. */
type Editing =
  | { kind: "workout"; record: Activity }
  | { kind: "alcohol"; record: Alcohol }
  | { kind: "travel"; record: Travel }
  | { kind: "illness"; record: Illness }
  | { kind: "injury"; record: Injury };

export function DaySummaryCard() {
  const navigate = useNavigate();
  const {
    data: activities = [],
    error: activitiesError,
    isPending: activitiesPending,
  } = useActivities(dateFilters);
  const {
    data: alcohol = [],
    error: alcoholError,
    isPending: alcoholPending,
  } = useAlcohol(dateFilters);
  const {
    todayCheckIn,
    error: checkInsError,
    isPending: checkInsPending,
  } = useCheckIns(dateFilters);
  const {
    data: illnesses = [],
    error: illnessesError,
    isPending: illnessesPending,
  } = useIllnesses(dateFilters);
  const {
    data: injuries = [],
    error: injuriesError,
    isPending: injuriesPending,
  } = useInjuries(dateFilters);
  const {
    data: travel = [],
    error: travelError,
    isPending: travelPending,
  } = useTravel(dateFilters);

  const failed =
    !!alcoholError ||
    !!activitiesError ||
    !!checkInsError ||
    !!illnessesError ||
    !!injuriesError ||
    !!travelError;
  const isPending = [
    activitiesPending,
    alcoholPending,
    checkInsPending,
    illnessesPending,
    injuriesPending,
    travelPending,
  ].some((query) => query);

  const [editing, setEditing] = useState<Editing>();

  const hasEntries =
    activities.length +
      alcohol.length +
      travel.length +
      illnesses.length +
      injuries.length >
    0;

  const close = () => setEditing(undefined);

  if (failed) {
    return (
      <Card className="h-full">
        <div className="flex flex-col gap-4">
          <h2 className="text-xs font-medium tracking-wide text-muted uppercase">
            {format(new Date(), "EEEE, MMM d")}
          </h2>
          <p className="text-sm text-danger">
            Unable to load today's entries. Refresh the page to try again.
          </p>
        </div>
      </Card>
    );
  }

  if (isPending) return <DaySummarySkeleton />;

  return (
    <Card className="h-full">
      <div className="flex h-full flex-col gap-4">
        <h2 className="text-xs font-medium tracking-wide text-muted uppercase">
          {format(new Date(), "EEEE, MMM d")}
        </h2>

        <div className="rounded-sm bg-default p-3">
          <p className="text-xs font-medium tracking-wide text-muted uppercase">
            Check-in
          </p>
          <p className="text-sm text-muted mt-1">
            {todayCheckIn
              ? `${hours(todayCheckIn.sleepMinutes)} Sleep · Soreness ${todayCheckIn.soreness} · Stress ${todayCheckIn.stress} · Energy ${todayCheckIn.energy}`
              : "Not done yet today"}
          </p>
        </div>

        {hasEntries ? (
          <ul className="flex flex-col divide-y divide-separator border-t border-separator">
            {activities.map((activity) => (
              <DayEntryRow
                key={`workout-${activity.id}`}
                kind="workout"
                title={`${capitalize(activity.type)} · ${activity.durationMinutes} min`}
                detail={`Effort ${activity.effort} · load ${activity.durationMinutes * activity.effort}`}
                onEdit={() => setEditing({ kind: "workout", record: activity })}
              />
            ))}
            {alcohol.map((entry) => (
              <DayEntryRow
                key={`alcohol-${entry.id}`}
                kind="alcohol"
                title={`${entry.drinks} ${entry.drinks === 1 ? "drink" : "drinks"}`}
                detail="Logged for this day"
                onEdit={() => setEditing({ kind: "alcohol", record: entry })}
              />
            ))}
            {travel.map((trip) => (
              <DayEntryRow
                key={`travel-${trip.id}`}
                kind="travel"
                title={trip.destination}
                detail={
                  trip.altitudeM === null
                    ? `Day ${dayOf(trip.startDate, today())} of trip`
                    : `Day ${dayOf(trip.startDate, today())} of trip · ${trip.altitudeM.toLocaleString()} m`
                }
                onEdit={() => setEditing({ kind: "travel", record: trip })}
              />
            ))}
            {illnesses.map((illness) => (
              <DayEntryRow
                key={`illness-${illness.id}`}
                kind="illness"
                title={`Illness · ${capitalize(illness.severity)}`}
                detail={`Day ${dayOf(illness.startDate, today())} · ongoing`}
                onEdit={() => setEditing({ kind: "illness", record: illness })}
              />
            ))}
            {injuries.map((injury) => (
              <DayEntryRow
                key={`injury-${injury.id}`}
                kind="injury"
                title={`${capitalize(injury.bodyArea)} injury · severity ${injury.severity}/10`}
                detail={`Day ${dayOf(injury.startDate, today())} · ongoing`}
                onEdit={() => setEditing({ kind: "injury", record: injury })}
              />
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">Nothing logged for today yet.</p>
        )}

        <Button
          variant="outline"
          className="mt-auto"
          icon={<PlusIcon className="size-4" aria-hidden />}
          onPress={() => navigate("/log")}
        >
          Add to this day
        </Button>
      </div>

      {editing?.kind === "workout" && (
        <ActivityModal activity={editing.record} onClose={close} />
      )}
      {editing?.kind === "alcohol" && (
        <AlcoholModal entry={editing.record} onClose={close} />
      )}
      {editing?.kind === "travel" && (
        <TravelModal trip={editing.record} onClose={close} />
      )}
      {editing?.kind === "illness" && (
        <IllnessModal illness={editing.record} onClose={close} />
      )}
      {editing?.kind === "injury" && (
        <InjuryModal injury={editing.record} onClose={close} />
      )}
    </Card>
  );
}
