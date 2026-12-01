import type { Readiness } from "@health-tracker/shared";
import { PlusIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";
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
import { useTodayCheckIn } from "@/queries/useTodayCheckIn";
import { useTravel } from "@/queries/useTravel";
import { Button, Card } from "@/ui";
import { type DayEntry, entriesForDay } from "@/utils/daySummaryUtils";
import { hours, today } from "@/utils/utils";

/** Colour of the readiness dot, matching the gauge. */
const readinessDot: Record<Readiness, string> = {
  rest: "bg-danger",
  easy: "bg-warning",
  moderate: "bg-accent",
  go: "bg-success",
};

type DaySummaryCardProps = {
  readiness: Readiness;
};

/**
 * Today at a glance: the readiness, this morning's check-in, and everything logged for today
 * (workouts, drinks, and any trip, illness or injury still going), each with an Edit button.
 */
export function DaySummaryCard({ readiness }: DaySummaryCardProps) {
  const navigate = useNavigate();
  const { todayCheckIn } = useTodayCheckIn();
  const { data: activities = [] } = useActivities();
  const { data: alcohol = [] } = useAlcohol();
  const { data: illnesses = [] } = useIllnesses();
  const { data: injuries = [] } = useInjuries();
  const { data: travel = [] } = useTravel();
  // The entry whose edit modal is open, if any.
  const [editing, setEditing] = useState<DayEntry>();

  const entries = entriesForDay(
    { activities, alcohol, illnesses, injuries, travel },
    today(),
  );
  const close = () => setEditing(undefined);

  return (
    <Card className="h-full">
      <div className="flex h-full flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-sm font-medium tracking-wide text-muted uppercase">
            {format(new Date(), "EEEE, MMM d")}
          </h2>
          <p className="flex items-center gap-2">
            <span
              className={clsx("size-2 rounded-full", readinessDot[readiness])}
              aria-hidden
            />
            Readiness: <span className="capitalize">{readiness}</span>
          </p>
        </div>

        <div className="rounded-sm bg-default p-3">
          <p className="text-sm font-medium text-muted">Check-in</p>
          <p>
            {todayCheckIn
              ? `${hours(todayCheckIn.sleepMinutes)} sleep · soreness ${todayCheckIn.soreness} · stress ${todayCheckIn.stress} · energy ${todayCheckIn.energy}`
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
          onPress={() => void navigate("/log")}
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
