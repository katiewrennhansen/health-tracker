import { Card } from "../Card";
import { Skeleton } from "../Skeleton";

type MonthSummarySkeletonProps = {
  /**
   * Announce "Loading" to screen readers (default). Turn off inside a page skeleton that already
   * does, so the page has one loading message, not two.
   */
  announce?: boolean;
};

/** The month summary card while the month's entries load: the title and its six figures. */
export function MonthSummarySkeleton({
  announce = true,
}: MonthSummarySkeletonProps) {
  return (
    <div
      role={announce ? "status" : undefined}
      aria-label={announce ? "Loading" : undefined}
      className="h-full"
    >
      <Card className="h-full">
        <div className="flex flex-col gap-4">
          <Skeleton className="h-3 w-32" />
          <div className="grid grid-cols-2 gap-x-6 gap-y-5">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="flex flex-col gap-1">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-7 w-12" />
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}
