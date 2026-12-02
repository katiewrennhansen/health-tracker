import { useQueryStates } from "nuqs";
import { useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { ActivitiesTable } from "@/features/History/ActivitiesTable";
import { AlcoholTable } from "@/features/History/AlcoholTable";
import type { HistoryView } from "@/features/History/HistoryFilter";
import { HistoryFilters } from "@/features/History/HistoryFilters";
import { IllnessesTable } from "@/features/History/IllnessesTable";
import { InjuriesTable } from "@/features/History/InjuriesTable";
import { TripsTable } from "@/features/History/TripsTable";
import { parseAsIsoDate } from "@/utils/utils";

/**
 * History page: filters to pick what to show (workouts, alcohol, illnesses, injuries or trips) and
 * a date range, then that table. Each table loads its own entries for the range.
 */
export function History() {
  const [view, setView] = useState<HistoryView>("workouts");
  // The date range lives in the URL (?startDate=...&endDate=...), so it survives a reload.
  const [dates, setDates] = useQueryStates({
    startDate: parseAsIsoDate,
    endDate: parseAsIsoDate,
  });

  const handleViewChange = (newView: HistoryView) => {
    setView(newView);
    // Start each view unfiltered: null removes both dates from the URL.
    void setDates(null);
  };

  return (
    // One screen tall (minus main's py-6 padding), so the selected table takes the rest of the
    // screen and scrolls inside.
    <section className="flex h-[calc(100dvh-3rem)] flex-col gap-4">
      <PageHeader
        title="History"
        description="Everything you've logged, newest first."
      />

      <HistoryFilters
        view={view}
        onViewChange={handleViewChange}
        dates={dates}
        onDatesChange={(changed) => setDates(changed)}
      />

      {view === "workouts" && <ActivitiesTable dates={dates} />}
      {view === "alcohol" && <AlcoholTable dates={dates} />}
      {view === "illnesses" && <IllnessesTable dates={dates} />}
      {view === "injuries" && <InjuriesTable dates={dates} />}
      {view === "trips" && <TripsTable dates={dates} />}
    </section>
  );
}
