import { format } from "date-fns";
import { useMonthSummary } from "@/queries/useMonthSummary";
import { Card, MonthSummarySkeleton } from "@/ui";
import { formatDuration } from "@/utils/daySummaryUtils";

/** Totals for the month so far: workouts, time training, and days travelling, injured and ill. */
export function MonthSummaryCard() {
  const { data: summary, isPending } = useMonthSummary();

  if (isPending) return <MonthSummarySkeleton />;

  // Loaded, but with no totals: the request failed.
  if (!summary) {
    return (
      <Card className="h-full">
        <div className="flex flex-col gap-4">
          <p className="text-sm text-danger">
            Unable to load this month's totals. Refresh the page to try again.
          </p>
        </div>
      </Card>
    );
  }

  const stats = [
    { label: "Workouts", value: String(summary.workouts) },
    { label: "Time training", value: formatDuration(summary.trainingMinutes) },
    { label: "Days travelling", value: String(summary.travelDays) },
    { label: "Drinks", value: String(summary.drinks) },
    { label: "Days injured", value: String(summary.injuryDays) },
    { label: "Days ill", value: String(summary.illnessDays) },
  ];

  return (
    <Card className="h-full">
      <div className="flex flex-col gap-4">
        <h2 className="text-xs font-medium tracking-wide text-muted uppercase">
          {format(new Date(), "MMMM")} so far
        </h2>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-5">
          {stats.map(({ label, value }) => (
            <div key={label} className="flex flex-col gap-1">
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="text-xl font-bold">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Card>
  );
}
