import { Skeleton } from "../Skeleton";

type CheckInBannerSkeletonProps = {
  /**
   * Announce "Loading" to screen readers (default). Turn off while the page's own skeleton is
   * showing, so the page has one loading message, not two.
   */
  announce?: boolean;
};

/**
 * The check-in banner on Today while today's check-in loads: the icon tile, title and description,
 * and the buttons on the right. Stands in for both the "Morning check-in" prompt and the "Check-in
 * completed" banner, so neither flashes up before we know which is right.
 */
export function CheckInBannerSkeleton({
  announce = true,
}: CheckInBannerSkeletonProps) {
  return (
    <div
      role={announce ? "status" : undefined}
      aria-label={announce ? "Loading" : undefined}
      className="flex flex-wrap items-center gap-3 rounded-sm border border-border bg-surface p-4"
    >
      <Skeleton className="size-9 shrink-0" />
      <div className="flex min-w-48 flex-1 flex-col gap-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-3 w-full max-w-md" />
      </div>
      <div className="ml-auto flex shrink-0 gap-2">
        <Skeleton className="h-10 w-16" />
        <Skeleton className="h-10 w-36" />
      </div>
    </div>
  );
}
