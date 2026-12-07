import { format } from "date-fns";
import { useActivities } from "@/queries/useActivities";
import { useAlcohol } from "@/queries/useAlcohol";
import { useIllnesses } from "@/queries/useIllnesses";
import { useInjuries } from "@/queries/useInjuries";
import { useTravel } from "@/queries/useTravel";
import { Card, MonthSummarySkeleton } from "@/ui";
import { formatDuration } from "@/utils/daySummaryUtils";
import { countDays, firstDayOfMonth, today } from "@/utils/utils";

const dateFilters = {
  startDate: firstDayOfMonth(),
  endDate: today(),
};

/** Totals for the month so far: workouts, time training, and days travelling, injured and ill. */
export function MonthSummaryCard() {
  const activitiesQuery = useActivities(dateFilters);
  const alcoholQuery = useAlcohol(dateFilters);
  const illnessesQuery = useIllnesses(dateFilters);
  const injuriesQuery = useInjuries(dateFilters);
  const travelQuery = useTravel(dateFilters);
  const { data: activities = [] } = activitiesQuery;
  const { data: alcohol = [] } = alcoholQuery;
  const { data: illnesses = [] } = illnessesQuery;
  const { data: injuries = [] } = injuriesQuery;
  const { data: travel = [] } = travelQuery;
  const queries = [
    activitiesQuery,
    alcoholQuery,
    illnessesQuery,
    injuriesQuery,
    travelQuery,
  ];
  const failed = queries.some(
    (query) => query.error && query.data === undefined,
  );
  const isPending = queries.some((query) => query.isPending);

  const trainingMinutes = activities.reduce(
    (sum, activity) => sum + activity.durationMinutes,
    0,
  );

  const totalDrinks = alcohol.reduce((sum, drink) => sum + drink.drinks, 0);

  // Days so far this month, each counted once however many entries cover it.
  const { startDate, endDate } = dateFilters;
  const travelDays = countDays(travel, startDate, endDate, {
    endDayCounts: true,
  });
  const injuryDays = countDays(injuries, startDate, endDate, {
    endDayCounts: false,
  });
  const illnessDays = countDays(illnesses, startDate, endDate, {
    endDayCounts: false,
  });

  const stats = [
    { label: "Workouts", value: String(activities.length) },
    { label: "Time training", value: formatDuration(trainingMinutes) },
    { label: "Days travelling", value: String(travelDays) },
    { label: "Drinks", value: String(totalDrinks) },
    { label: "Days injured", value: String(injuryDays) },
    { label: "Days ill", value: String(illnessDays) },
  ];

  if (failed) {
    return (
      <Card className="h-full">
        <div className="flex flex-col gap-4">
          <h2 className="text-xs font-medium tracking-wide text-muted uppercase">
            {format(new Date(), "MMMM")} so far
          </h2>
          <p className="text-sm text-danger">
            Unable to load this month's totals. Refresh the page to try again.
          </p>
        </div>
      </Card>
    );
  }
  if (isPending) return <MonthSummarySkeleton />;

  return (
    <Card className="h-full">
      <div className="flex flex-col gap-4">
        <h2 className="text-xs font-medium tracking-wide text-muted uppercase">
          {format(new Date(), "MMMM")} so far
        </h2>
        {/* Each figure is a label (dt) over its value (dd). */}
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
