import { Card } from "../Card";
import { Skeleton } from "../Skeleton";

type RollingLoadSkeletonProps = {
  /**
   * Announce "Loading" to screen readers (default). Turn off inside a page skeleton that already
   * does, so the page has one loading message, not two.
   */
  announce?: boolean;
};

/**
 * The training load trend card while the summary loads: the title and subtitle, the status on the
 * right, the chart and the note under it.
 */
export function RollingLoadSkeleton({
  announce = true,
}: RollingLoadSkeletonProps) {
  return (
    <div
      role={announce ? "status" : undefined}
      aria-label={announce ? "Loading" : undefined}
    >
      <Card>
        <div className="flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1.5">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-4 w-56" />
            </div>
            <Skeleton className="h-6 w-24 rounded-full" />
          </div>
          <Skeleton className="h-60 w-full" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      </Card>
    </div>
  );
}
