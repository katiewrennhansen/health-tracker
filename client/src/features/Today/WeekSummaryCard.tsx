import { useSummary } from "@/queries/useSummary";
import { Card, SectionLabel, WeekSummarySkeleton } from "@/ui";
import { formatDuration } from "@/utils/daySummaryUtils";

/**
 * Totals for the user's last 7 days: workouts, time training, drinks, and days travelling, injured
 * and ill. The week ends today once today's check-in is done, otherwise yesterday.
 */
export function WeekSummaryCard() {
  const { data: summary, isPending } = useSummary();

  if (isPending) return <WeekSummarySkeleton />;

  // Loaded, but with no totals: the request failed.
  if (!summary) {
    return (
      <Card className="h-full">
        <div className="flex flex-col gap-4">
          <p className="text-sm text-danger">
            Unable to load this week's totals. Refresh the page to try again.
          </p>
        </div>
      </Card>
    );
  }

  const { week } = summary;
  const stats = [
    { label: "Workouts", value: String(week.workouts) },
    { label: "Time training", value: formatDuration(week.trainingMinutes) },
    { label: "Days travelling", value: String(week.travelDays) },
    { label: "Drinks", value: String(week.drinks) },
    { label: "Days injured", value: String(week.injuryDays) },
    { label: "Days ill", value: String(week.illnessDays) },
  ];

  return (
    <Card className="h-full">
      <div className="flex flex-col gap-4">
        <SectionLabel as="h2">Week so far</SectionLabel>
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
