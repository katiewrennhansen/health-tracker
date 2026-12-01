import type { CheckIn } from "@health-tracker/shared";
import { PencilIcon } from "@heroicons/react/24/solid";
import { Button } from "@heroui/react";
import { Card, type TableColumn, Table, RatingChip } from "@/ui";
import { formatDate, hours } from "@/utils/utils";

type PastWeekTableProps = {
  /** The user's check-ins, newest first (as the API returns them). */
  checkIns: CheckIn[];
  onEdit: (checkIn: CheckIn) => void;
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

/** The last seven check-ins with an edit button each, plus the average sleep over the last fourteen. */
export function PastWeekTable({ checkIns, onEdit }: PastWeekTableProps) {
  const pastWeek = checkIns.slice(0, 7);
  const lastFortnight = checkIns.slice(0, 14);
  const usualSleepMinutes = lastFortnight.length
    ? lastFortnight.reduce((total, c) => total + c.sleepMinutes, 0) /
      lastFortnight.length
    : null;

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
      >
        {pastWeek.map((checkIn) => (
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
      {usualSleepMinutes !== null && (
        <div className="text-sm text-muted">
          {`Your usual sleep: ${hours(usualSleepMinutes)} (${lastFortnight.length}-day average)`}
        </div>
      )}
    </Card>
  );
}
