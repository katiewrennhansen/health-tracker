import type { CheckIn } from "@health-tracker/shared";
import { PencilIcon } from "@heroicons/react/24/solid";
import { Button } from "@heroui/react";
import {
  Card,
  RatingChip,
  Table,
  type TableColumn,
  type TableLoadMore,
} from "@/ui";
import { formatDate, hours } from "@/utils/utils";

type PastWeekTableProps = {
  /** The past week's check-ins, newest first (as the API returns them). */
  checkIns: CheckIn[];
  onEdit: (checkIn: CheckIn) => void;
  /** Loads more check-ins as the table is scrolled, from `usePaginatedCheckIns`. */
  loadMore?: TableLoadMore;
  /** The error from loading the check-ins, if any; the table then says they couldn't be loaded. */
  error?: Error | null;
  /**
   * The user's average sleep in minutes across all their check-ins, from the summary
   * (`useSummary`), or null with none (or before it has loaded).
   */
  averageSleep: number | null;
};

const columns: readonly TableColumn[] = [
  { label: "Date", isRowHeader: true },
  { label: "Sleep", align: "end" },
  { label: "Soreness", align: "end" },
  { label: "Mood", align: "end" },
  { label: "Energy", align: "end" },
  { label: "Stress", align: "end" },
  { label: "Actions", align: "end" },
];

/**
 * The check-ins loaded so far with an edit button each, plus the user's average sleep. With `loadMore`,
 * more load as the table is scrolled.
 */
export function PastWeekTable({
  checkIns,
  onEdit,
  loadMore,
  error,
  averageSleep,
}: PastWeekTableProps) {
  return (
    <Card
      title="Past week"
      className="min-h-72 flex-1"
      contentClassName="min-h-0"
    >
      <Table
        aria-label="Past week of check-ins"
        columns={columns}
        emptyMessage="No check-ins yet."
        error={error}
        errorMessage="Unable to load your check-ins."
        loadMore={loadMore}
      >
        {checkIns.map((checkIn) => (
          <Table.Row key={checkIn.id} id={checkIn.id}>
            <Table.Cell>{formatDate(checkIn.date)}</Table.Cell>
            <Table.Cell className="text-end">
              {hours(checkIn.sleepMinutes)}
            </Table.Cell>
            <Table.Cell className="text-end">
              <RatingChip value={checkIn.soreness} reverse />
            </Table.Cell>
            <Table.Cell className="text-end">
              <RatingChip value={checkIn.mood} />
            </Table.Cell>
            <Table.Cell className="text-end">
              <RatingChip value={checkIn.energy} />
            </Table.Cell>
            <Table.Cell className="text-end">
              <RatingChip value={checkIn.stress} reverse />
            </Table.Cell>
            <Table.Cell className="flex justify-end gap-2">
              <Button
                isIconOnly
                aria-label={`Edit check-in for ${formatDate(checkIn.date)}`}
                size="sm"
                variant="outline"
                onPress={() => onEdit(checkIn)}
              >
                <PencilIcon className="size-4" />
              </Button>
            </Table.Cell>
          </Table.Row>
        ))}
      </Table>
      {averageSleep !== null && (
        <div className="text-sm text-muted">
          {`Sleep: ${hours(averageSleep)} (average)`}
        </div>
      )}
    </Card>
  );
}
