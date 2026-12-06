import { Card } from "../Card";
import { Skeleton } from "../Skeleton";

type DaySummarySkeletonProps = {
  /**
   * Announce "Loading" to screen readers (default). Turn off inside a page skeleton that already
   * does, so the page has one loading message, not two.
   */
  announce?: boolean;
};

/**
 * The day summary card while today's entries load: the date, the check-in box, a few entry rows
 * (icon tile and text) and the "Add to this day" button.
 */
export function DaySummarySkeleton({
  announce = true,
}: DaySummarySkeletonProps) {
  return (
    <div
      role={announce ? "status" : undefined}
      aria-label={announce ? "Loading" : undefined}
      className="h-full"
    >
      <Card className="h-full">
        <div className="flex h-full flex-col gap-4">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-16 w-full" />
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="size-9 shrink-0" />
              <div className="flex flex-1 flex-col gap-1.5">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </div>
          ))}
          <Skeleton className="mt-auto h-10 w-full" />
        </div>
      </Card>
    </div>
  );
}
