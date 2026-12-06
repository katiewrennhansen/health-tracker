import { Card } from "../Card";
import { Skeleton } from "../Skeleton";

/** One label-and-value placeholder, like a detail in the summary. */
const detail = (key: number) => (
  <div key={key} className="flex flex-1 flex-col gap-1">
    <Skeleton className="h-3 w-20" />
    <Skeleton className="h-5 w-28" />
  </div>
);

/**
 * The Account page's "Your details" card while the profile loads: the card title and Edit button,
 * then the summary's three rows (name, then age, height and weight, then location). Announced to
 * screen readers as "Loading".
 */
export function AccountDetailsSkeleton() {
  return (
    <div role="status" aria-label="Loading">
      <Card>
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-8 w-14" />
          </div>
          <div className="flex flex-col gap-4 sm:flex-row sm:gap-6">
            {[0, 1].map(detail)}
          </div>
          <div className="flex flex-col gap-4 sm:flex-row sm:gap-6">
            {[0, 1, 2].map(detail)}
          </div>
          <div className="flex flex-col gap-4 sm:flex-row sm:gap-6">
            {[0, 1, 2].map(detail)}
          </div>
        </div>
      </Card>
    </div>
  );
}
