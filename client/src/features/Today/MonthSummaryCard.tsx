import { format } from "date-fns";
import { useActivities } from "@/queries/useActivities";
import { useAlcohol } from "@/queries/useAlcohol";
import { useIllnesses } from "@/queries/useIllnesses";
import { useInjuries } from "@/queries/useInjuries";
import { useTravel } from "@/queries/useTravel";
import { Card } from "@/ui";
import { formatDuration, monthToDate } from "@/utils/daySummaryUtils";
import { today } from "@/utils/utils";

/** Totals for the month so far: workouts, time training, and days travelling, injured and ill. */
export function MonthSummaryCard() {
  const { data: activities = [] } = useActivities();
  const { data: alcohol = [] } = useAlcohol();
  const { data: illnesses = [] } = useIllnesses();
  const { data: injuries = [] } = useInjuries();
  const { data: travel = [] } = useTravel();

  const totals = monthToDate(
    { activities, alcohol, illnesses, injuries, travel },
    today(),
  );
  const stats = [
    { label: "Workouts", value: String(totals.workouts) },
    { label: "Time training", value: formatDuration(totals.trainingMinutes) },
    { label: "Days travelling", value: String(totals.daysTravelling) },
    { label: "Drinks", value: String(totals.drinks) },
    { label: "Days injured", value: String(totals.daysInjured) },
    { label: "Days ill", value: String(totals.daysIll) },
  ];

  return (
    <Card className="h-full">
      <div className="flex flex-col gap-4">
        <h2 className="text-sm font-medium tracking-wide text-muted uppercase">
          {format(new Date(), "MMMM")} so far
        </h2>
        {/* Each figure is a label (dt) over its value (dd). */}
        <dl className="grid grid-cols-2 gap-x-6 gap-y-5">
          {stats.map(({ label, value }) => (
            <div key={label} className="flex flex-col gap-1">
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="font-mono text-2xl font-bold">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Card>
  );
}
