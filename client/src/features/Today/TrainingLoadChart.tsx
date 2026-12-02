import type { Advice } from "@health-tracker/shared";
import { Card } from "@heroui/react";
import clsx from "clsx";
import { format, parseISO } from "date-fns";
import { formatNumber } from "@/utils/utils";

/** Height of the tallest bar, in rem. The bar area is a little taller so the value fits above it. */
const maxBarRem = 8;

type TrainingLoadChartProps = {
  /** The 7-day load from today's advice (worked out on the server). */
  trainingLoad: Advice["trainingLoad"];
};

/**
 * Bar chart of training load (duration × effort) for the last 7 days, with this week's total
 * compared with the previous 4 weeks' weekly average. The most recent day with a session is highlighted.
 */
export function TrainingLoadChart({ trainingLoad }: TrainingLoadChartProps) {
  const { days, sevenDayTotal } = trainingLoad;
  const maxLoad = Math.max(...days.map((day) => day.load), 1);

  return (
    <Card className="rounded-sm">
      <div className="flex flex-row flex-wrap items-baseline justify-between gap-2">
        <p className="text-xs font-medium tracking-wide text-muted uppercase">
          7 Day training load
        </p>
        <p className="text-xs font-medium tracking-wide text-muted uppercase">
          Total:{" "}
          <span className="font-semibold text-foreground">
            {formatNumber(sevenDayTotal)}
          </span>{" "}
        </p>
      </div>

      <ol className="grid grid-cols-7 gap-2 sm:gap-6">
        {days.map((day, index) => {
          const isToday = index === days.length - 1;
          const label = isToday ? "Today" : format(parseISO(day.date), "EEE");
          return (
            <li
              key={day.date}
              className="flex flex-col items-center gap-2"
              aria-label={`${label}: load ${day.hasSessions ? day.load : "none logged"}`}
            >
              {/* Bar area: the value sits on top of the bar, bars grow up from the baseline. */}
              <div
                className="flex h-40 w-full flex-col items-center justify-end gap-1"
                aria-hidden
              >
                <span className="text-xs text-muted">
                  {isToday && !day.hasSessions ? "—" : day.load}
                </span>
                {day.load > 0 ? (
                  <div
                    className={clsx(
                      "w-full max-w-12 rounded-sm",
                      isToday ? "bg-accent" : "bg-accent/40",
                    )}
                    style={{
                      height: `${(day.load / maxLoad) * maxBarRem}rem`,
                    }}
                  />
                ) : (
                  <div className="h-0.5 w-full max-w-12 bg-separator" />
                )}
              </div>
              <span
                className={clsx(
                  "text-sm",
                  isToday ? "font-semibold" : "text-muted",
                )}
                aria-hidden
              >
                {label}
              </span>
            </li>
          );
        })}
      </ol>

      <div className="text-sm text-muted">
        Load = duration × effort for each session.
      </div>
    </Card>
  );
}
