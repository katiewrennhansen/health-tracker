import {
  type HistoryView,
  HistoryFilter,
} from "@/features/History/HistoryFilter";
import { DatePickerField } from "@/ui";

type HistoryDates = { startDate: string | null; endDate: string | null };

type HistoryFiltersProps = {
  view: HistoryView;
  onViewChange: (view: HistoryView) => void;
  /** The date range, each end `YYYY-MM-DD` or `null` for no limit. */
  dates: HistoryDates;
  /** Called with just the end that changed. */
  onDatesChange: (dates: Partial<HistoryDates>) => void;
};

/** The controls above the History table: which kind of entry to show, and a From/To date range. */
export function HistoryFilters({
  view,
  onViewChange,
  dates,
  onDatesChange,
}: HistoryFiltersProps) {
  return (
    <div className="flex flex-col gap-4">
      <HistoryFilter value={view} onChange={onViewChange} />
      <div className="flex flex-wrap gap-3 *:w-44">
        <DatePickerField
          label="From"
          calendarLabel="From date"
          name="startDate"
          value={dates.startDate}
          onChange={(startDate) => onDatesChange({ startDate })}
          onBlur={() => undefined}
        />
        <DatePickerField
          label="To"
          calendarLabel="To date"
          name="endDate"
          value={dates.endDate}
          onChange={(endDate) => onDatesChange({ endDate })}
          onBlur={() => undefined}
        />
      </div>
    </div>
  );
}
