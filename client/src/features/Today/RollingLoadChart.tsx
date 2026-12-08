import {
  type RollingLoad,
  highLoadRatio,
  lowLoadRatio,
  minBaselineWeeks,
} from "@health-tracker/shared";
import { Chip } from "@heroui/react";
import { differenceInCalendarDays, format, parseISO } from "date-fns";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { RollingLoadTooltip } from "@/features/Today/RollingLoadTooltip";
import { useSummary } from "@/queries/useSummary";
import { Card, RollingLoadSkeleton, SectionLabel } from "@/ui";
import { formatNumber } from "@/utils/utils";

type Day = RollingLoad["days"][number];
type Range = NonNullable<RollingLoad["range"]>;

/** Where a 7-day total sits against the healthy range. */
const placeIn = (total: number, range: Range) =>
  total > range.high ? "above" : total < range.low ? "below" : "within";

/**
 * Today's status against the range, e.g. "Above your range since Thursday": the first day of the
 * run of days ending today that are all on the same side. A weekday within the last week, else a date.
 */
const statusText = (days: readonly Day[], range: Range) => {
  const last = days.at(-1);
  if (!last) return null;
  const place = placeIn(last.total, range);
  if (place === "within") return "Within your healthy range";

  let start = last;
  for (const day of [...days].reverse()) {
    if (placeIn(day.total, range) !== place) break;
    start = day;
  }
  const startDate = parseISO(start.date);
  const since =
    differenceInCalendarDays(parseISO(last.date), startDate) < 7
      ? format(startDate, "EEEE")
      : format(startDate, "MMM d");
  const side = place === "above" ? "Above" : "Below";
  return start === last
    ? `${side} your range today`
    : `${side} your range since ${since}`;
};

/** Weekly x-axis ticks counting back from today, so today is always labelled. */
const weeklyTicks = (days: readonly Day[]) =>
  days
    .filter((_, index) => (days.length - 1 - index) % 7 === 0)
    .map((day) => day.date);

const tickStyle = { fill: "var(--muted)", fontSize: 12 };

/**
 * Training load as a rolling 7-day total over the last 4 weeks, against the user's healthy range
 * (0.8–1.3× their 4-week weekly average), with today's ratio to that average. From the summary
 * (`useSummary`); hover a day for its total. A table gives screen readers the same numbers.
 */
export function RollingLoadChart() {
  const { data: summary, isPending } = useSummary();

  if (isPending) return <RollingLoadSkeleton />;

  // Loaded, but with nothing to show: the request failed.
  if (!summary) {
    return (
      <Card>
        <div className="flex flex-col gap-4">
          <SectionLabel as="h2">Training load</SectionLabel>
          <p className="text-sm text-danger">
            Unable to load your training load trend. Refresh the page to try
            again.
          </p>
        </div>
      </Card>
    );
  }

  const { days, range, ratio } = summary.rollingLoad;
  const last = days.at(-1);
  const place = range && last ? placeIn(last.total, range) : null;
  const status = range ? statusText(days, range) : null;

  return (
    <Card>
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <SectionLabel as="h2">Training load</SectionLabel>
            <p className="text-sm text-muted">
              Rolling 7-day total over the last 4 weeks
            </p>
          </div>
          {status && ratio !== null && (
            <div className="flex items-center gap-3">
              <span className="text-sm">{status}</span>
              <Chip
                variant="soft"
                size="sm"
                color={
                  place === "above"
                    ? "warning"
                    : place === "within"
                      ? "success"
                      : "default"
                }
              >
                <Chip.Label>{ratio.toFixed(1)}× usual</Chip.Label>
              </Chip>
            </div>
          )}
        </div>

        {/* The table below gives screen readers the same numbers. */}
        <div className="h-60" aria-hidden>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={days}
              margin={{ top: 24, right: 24, bottom: 0, left: 0 }}
            >
              <CartesianGrid vertical={false} stroke="var(--separator)" />
              {range && (
                <ReferenceArea
                  y1={range.low}
                  y2={range.high}
                  fill="var(--accent-soft)"
                  fillOpacity={1}
                  ifOverflow="extendDomain"
                  label={{
                    value: "Your healthy range",
                    position: "insideTopLeft",
                    fill: "var(--accent-soft-foreground)",
                    fontSize: 12,
                  }}
                />
              )}
              <XAxis
                dataKey="date"
                ticks={weeklyTicks(days)}
                tickFormatter={(date: string) =>
                  format(parseISO(date), "MMM d")
                }
                tick={tickStyle}
                tickLine={false}
                axisLine={{ stroke: "var(--separator)" }}
              />
              <YAxis
                tickFormatter={formatNumber}
                tick={tickStyle}
                tickLine={false}
                axisLine={false}
                width={48}
              />
              <Tooltip
                content={<RollingLoadTooltip />}
                cursor={{ stroke: "var(--muted)", strokeDasharray: "3 3" }}
              />
              <Line
                dataKey="total"
                stroke="var(--foreground)"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, stroke: "var(--surface)", strokeWidth: 2 }}
                isAnimationActive={false}
              />
              {last && (
                <ReferenceDot
                  x={last.date}
                  y={last.total}
                  r={5}
                  fill={
                    place === "above" ? "var(--warning)" : "var(--foreground)"
                  }
                  stroke="var(--surface)"
                  strokeWidth={2}
                  label={{
                    value: formatNumber(last.total),
                    position: "top",
                    fill: "var(--foreground)",
                    fontSize: 12,
                  }}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Hidden on a wrapper, not the table: a table ignores sr-only's 1px size and overflow, so
            it would grow to its full height and stretch the page below the card. */}
        <div className="sr-only">
          <table>
            <caption>Rolling 7-day training load for the last 4 weeks</caption>
            <thead>
              <tr>
                <th scope="col">Day</th>
                <th scope="col">7-day load</th>
              </tr>
            </thead>
            <tbody>
              {days.map((day) => (
                <tr key={day.date}>
                  <td>{format(parseISO(day.date), "MMM d")}</td>
                  <td>{formatNumber(day.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-sm text-muted">
          {range
            ? `Load = minutes × effort for each workout. Your healthy range is ${lowLoadRatio}–${highLoadRatio}× your 4-week weekly average (${formatNumber(range.low / lowLoadRatio)}).`
            : `Load = minutes × effort for each workout. Your healthy range appears after ${minBaselineWeeks} full weeks of logging workouts, so it's based on your own training.`}
        </p>
      </div>
    </Card>
  );
}
