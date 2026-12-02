import type { CheckIn as CheckInEntry } from "@health-tracker/shared";
import { Spinner } from "@heroui/react";
import { format } from "date-fns";
import { useState } from "react";
import { CheckInSuccessBanner } from "@/components/CheckInSucessBanner";
import { CheckInForm } from "@/features/CheckIns/CheckInForm";
import { PastWeekTable } from "@/features/CheckIns/PastWeekTable";
import { useCheckIns } from "@/queries/useCheckIns";
import { useTodayCheckIn } from "@/queries/useTodayCheckIn";
import { CheckInModal } from "@/components/CheckInModal";
import { Card } from "@/ui";

/**
 * Check-in page: today's form (or, once it's done, a banner to edit it), then the past week, where
 * each check-in can be edited. Editing opens the same form in a modal.
 */
export function CheckIn() {
  const { data: checkIns = [], isPending, error } = useCheckIns();
  const { todayCheckIn } = useTodayCheckIn();
  const [editing, setEditing] = useState<CheckInEntry>();

  return (
    // One screen tall (minus main's py-6 padding), so the past-week table takes the rest of the
    // screen and scrolls inside.
    <section className="flex h-[calc(100dvh-3rem)] flex-col gap-6">
      <header className="flex flex-col gap-1">
        <p className="text-sm text-muted">
          {format(new Date(), "EEEE, MMMM d")}
        </p>
        <h1 className="text-3xl font-semibold">Morning check-in</h1>
        <p className="text-muted">
          Rate how you feel this morning. Today's advice updates when you save.
        </p>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-6">
        {!isPending &&
          (todayCheckIn ? (
            <CheckInSuccessBanner />
          ) : (
            <Card>
              <CheckInForm displayGrid />
            </Card>
          ))}
        {isPending && <Spinner />}
        {error && <p className="text-danger">Unable to load check-ins.</p>}
        {!isPending && !error && (
          <PastWeekTable checkIns={checkIns} onEdit={setEditing} />
        )}
      </div>

      {editing && (
        <CheckInModal checkIn={editing} onClose={() => setEditing(undefined)} />
      )}
    </section>
  );
}
