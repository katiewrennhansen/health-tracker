import clsx from "clsx";
import { Card } from "../Card";
import { Skeleton } from "../Skeleton";
import { DaySummarySkeleton } from "./DaySummarySkeleton";
import { WeekSummarySkeleton } from "./WeekSummarySkeleton";
import { RollingLoadSkeleton } from "./RollingLoadSkeleton";

/**
 * Today's loading state, in the page's layout: the readiness card (gauge, headline, summary and
 * suggested session) beside the factors card, the day and week summaries, then the 7-day load
 * chart. Announced to screen readers as "Loading".
 */
export function TodaySkeleton() {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-4">
      <div className="grid items-stretch gap-4 lg:grid-cols-[3fr_2fr]">
        <Card className="h-full">
          <div className="flex flex-col gap-4">
            <Skeleton className="mx-auto size-44 rounded-full" />
            <Skeleton className="h-7 w-2/3" />
            <div className="flex flex-col gap-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-4/5" />
            </div>
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </Card>
        <Card className="h-full">
          <div className="flex flex-col gap-4">
            <Skeleton className="h-6 w-40" />
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="flex items-center justify-between gap-4">
                <div className="flex flex-col gap-1.5">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-3 w-40" />
                </div>
                <Skeleton className="h-6 w-16 rounded-full" />
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid items-stretch gap-4 lg:grid-cols-2">
        <DaySummarySkeleton announce={false} />
        <WeekSummarySkeleton announce={false} />
      </div>

      <Card>
        <div className="flex flex-col gap-4">
          <Skeleton className="h-6 w-44" />
          <div className="flex h-40 items-end gap-4">
            {[
              "h-1/2",
              "h-3/4",
              "h-1/3",
              "h-full",
              "h-2/3",
              "h-1/4",
              "h-1/2",
            ].map((height, i) => (
              <Skeleton key={i} className={clsx(height, "flex-1")} />
            ))}
          </div>
        </div>
      </Card>

      <RollingLoadSkeleton announce={false} />
    </div>
  );
}
