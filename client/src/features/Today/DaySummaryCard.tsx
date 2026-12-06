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
import { type DayEntry, entriesForDay } from "@/utils/daySummaryUtils";
import { hours, today } from "@/utils/utils";

const dateFilters = {
  startDate: today(),
  endDate: today(),
};

export function DaySummaryCard() {
  const navigate = useNavigate();
  const activitiesQuery = useActivities(dateFilters);
  const alcoholQuery = useAlcohol(dateFilters);
  const checkInsQuery = useCheckIns(dateFilters);
  const illnessesQuery = useIllnesses(dateFilters);
  const injuriesQuery = useInjuries(dateFilters);
  const travelQuery = useTravel(dateFilters);
  const { data: activities = [] } = activitiesQuery;
  const { data: alcohol = [] } = alcoholQuery;
  const { todayCheckIn } = checkInsQuery;
  const { data: illnesses = [] } = illnessesQuery;
  const { data: injuries = [] } = injuriesQuery;
  const { data: travel = [] } = travelQuery;
  const queries = [
    activitiesQuery,
    alcoholQuery,
    checkInsQuery,
    illnessesQuery,
    injuriesQuery,
    travelQuery,
  ];
  const failed = queries.some((query) => query.error && query.data === undefined);
  const isPending = queries.some((query) => query.isPending);

  const [editing, setEditing] = useState<DayEntry>();

  const entries = entriesForDay(
    { activities, alcohol, illnesses, injuries, travel },
    today(),
  );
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

        {entries.length > 0 ? (
          <ul className="flex flex-col divide-y divide-separator border-t border-separator">
            {entries.map((entry) => (
              <DayEntryRow
                key={`${entry.kind}-${entry.record.id}`}
                entry={entry}
                onEdit={() => setEditing(entry)}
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
