import clsx from "clsx";
import { Card } from "../Card";
import { Skeleton } from "../Skeleton";

type SkeletonTableProps = {
  /** How many columns the real table has, so the placeholder lines up with it. */
  columns: number;
  /** Placeholder rows to show. */
  rows?: number;
  /** The real table card's classes, e.g. "min-h-72 flex-1", so it takes the same space. */
  className?: string;
  /**
   * Announce "Loading" to screen readers (default). Turn off inside a page skeleton that already
   * does, so the page has one loading message, not two.
   */
  announce?: boolean;
};

/**
 * The loading state of a table card (History's tables, Check-in's past week): a title, a header
 * row and a few rows of placeholder cells.
 */
export function SkeletonTable({
  columns,
  rows = 6,
  className,
  announce = true,
}: SkeletonTableProps) {
  const cells = Array.from({ length: columns }, (_, i) => i);

  return (
    <div
      role={announce ? "status" : undefined}
      aria-label={announce ? "Loading" : undefined}
      className={clsx("flex", className)}
    >
      <Card className="flex-1">
        <div className="flex flex-col gap-4">
          <Skeleton className="h-6 w-32" />
          <div className="flex gap-4 rounded-sm bg-default px-3 py-2.5">
            {cells.map((cell) => (
              <Skeleton key={cell} className="h-3 flex-1" />
            ))}
          </div>
          {Array.from({ length: rows }, (_, row) => (
            <div key={row} className="flex gap-4 px-3 py-1.5">
              {cells.map((cell) => (
                <Skeleton key={cell} className="h-4 flex-1" />
              ))}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
