import type { CheckIn as CheckInEntry } from "@health-tracker/shared";
import { useState } from "react";
import { CheckInSuccessBanner } from "@/components/CheckInSucessBanner";
import { CheckInForm } from "@/features/CheckIns/CheckInForm";
import { PastWeekTable } from "@/features/CheckIns/PastWeekTable";
import { usePaginatedCheckIns } from "@/queries/usePaginatedCheckIns";
import { useSummary } from "@/queries/useSummary";
import { CheckInModal } from "@/components/CheckInModal";
import { PageHeader } from "@/components/PageHeader";
import { Card, CheckInSkeleton } from "@/ui";
import { today } from "@/utils/utils";

/**
 * Check-in page: today's form (or, once it's done, a banner to edit it), then the past week, where
 * each check-in can be edited. Editing opens the same form in a modal.
 */
export function CheckIn() {
  const {
    items: checkIns,
    isPending,
    error,
    loadMore,
  } = usePaginatedCheckIns();
  // The average sleep across all check-ins, from the server's summary.
  const { data: summary } = useSummary();
  // Newest first, so today's check-in (if there is one) is always on the first page.
  const todayCheckIn = checkIns.find((checkIn) => checkIn.date === today());
  const [editing, setEditing] = useState<CheckInEntry>();

  return (
    // One screen tall (minus main's py-6 padding), so the past-week table takes the rest of the
    // screen and scrolls inside.
    <section className="flex h-[calc(100dvh-3rem)] flex-col gap-6">
      <PageHeader
        displayDate
        title="Morning check-in"
        description="Rate how you feel this morning. Today's advice updates when you save."
      />

      <div className="flex min-h-0 flex-1 flex-col gap-6">
        {!isPending &&
          (todayCheckIn ? (
            <CheckInSuccessBanner />
          ) : (
            <Card>
              <CheckInForm displayGrid />
            </Card>
          ))}
        {isPending && <CheckInSkeleton />}
        {!isPending && (
          <PastWeekTable
            checkIns={checkIns}
            onEdit={setEditing}
            loadMore={loadMore}
            error={error}
            averageSleep={summary?.averageSleep ?? null}
          />
        )}
      </div>

      {editing && (
        <CheckInModal checkIn={editing} onClose={() => setEditing(undefined)} />
      )}
    </section>
  );
}
