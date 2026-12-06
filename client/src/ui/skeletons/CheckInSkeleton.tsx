import { Card } from "../Card";
import { Skeleton } from "../Skeleton";
import { SkeletonTable } from "./SkeletonTable";

/**
 * The Check-in page's loading state: the check-in form card (sleep and four ratings in two
 * columns, then Save) above the past-week table. Announced to screen readers as "Loading".
 */
export function CheckInSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="flex min-h-0 flex-1 flex-col gap-6"
    >
      <Card>
        <div className="flex flex-col gap-4">
          <div className="grid-cols-2 gap-4 md:grid">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="flex flex-col gap-2 py-2">
                <Skeleton className="h-4 w-32" />
                <div className="flex gap-2">
                  {Array.from({ length: 5 }, (_, option) => (
                    <Skeleton key={option} className="h-9 flex-1" />
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <Skeleton className="h-10 w-32" />
          </div>
        </div>
      </Card>
      {/* The past week's 7 columns: date, sleep, mood, energy, soreness, stress, actions. */}
      <SkeletonTable columns={7} className="min-h-72 flex-1" announce={false} />
    </div>
  );
}
