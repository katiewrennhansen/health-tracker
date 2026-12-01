import type { Travel } from "@health-tracker/shared";
import { PencilIcon, TrashIcon } from "@heroicons/react/24/solid";
import { Button, Chip, toast } from "@heroui/react";
import { useTravelMutations } from "@/queries/useTravelMutations";
import { Card, type TableColumn, Table } from "@/ui";
import { formatDate } from "@/utils/utils";

type TripsTableProps = {
  trips: Travel[];
  onEdit: (trip: Travel) => void;
};

/** Hours as "+5 h" or "−3 h" (a real minus sign), or "—" when not given. */
const timeZoneText = (shift: number | null) =>
  shift === null || shift === 0
    ? "—"
    : `${shift > 0 ? "+" : "−"}${Math.abs(shift)} h`;

const columns: readonly TableColumn[] = [
  { label: "Destination", isRowHeader: true },
  { label: "Leaving" },
  { label: "Back" },
  { label: "Altitude", align: "end" },
  { label: "Time zone", align: "end" },
  { label: "Actions", align: "end" },
];

/** The user's trips, newest first: where, when, and the altitude and time zone change. */
export function TripsTable({ trips, onEdit }: TripsTableProps) {
  const { deleteTravel } = useTravelMutations();

  const handleDelete = async (id: string) => {
    try {
      await deleteTravel.mutateAsync(id);
      toast.success("Trip deleted");
    } catch {
      toast.danger("Failed to delete trip");
    }
  };

  return (
    <Card title="Trips" className="min-h-72 flex-1" contentClassName="min-h-0">
      <Table
        aria-label="Trips"
        columns={columns}
        emptyMessage="No trips logged."
        contentClassName="min-w-[760px]"
      >
        {trips.map((trip) => (
          <Table.Row key={trip.id} id={trip.id}>
            <Table.Cell>{trip.destination}</Table.Cell>
            <Table.Cell>{formatDate(trip.startDate)}</Table.Cell>
            <Table.Cell>
              {trip.endDate ? (
                formatDate(trip.endDate)
              ) : (
                <Chip variant="soft" color="accent" size="sm">
                  <Chip.Label>Away</Chip.Label>
                </Chip>
              )}
            </Table.Cell>
            <Table.Cell className="text-end">
              {trip.altitudeM === null
                ? "—"
                : `${trip.altitudeM.toLocaleString()} m`}
            </Table.Cell>
            <Table.Cell className="text-end">
              {timeZoneText(trip.timeZoneShift)}
            </Table.Cell>
            <Table.Cell className="flex justify-end gap-2">
              <Button
                isIconOnly
                aria-label={`Edit trip to ${trip.destination}`}
                size="sm"
                variant="outline"
                onPress={() => onEdit(trip)}
              >
                <PencilIcon className="size-4" />
              </Button>
              <Button
                isIconOnly
                aria-label={`Delete trip to ${trip.destination}`}
                size="sm"
                variant="danger-soft"
                onPress={() => handleDelete(trip.id)}
                isPending={
                  deleteTravel.isPending && deleteTravel.variables === trip.id
                }
              >
                <TrashIcon className="size-4" />
              </Button>
            </Table.Cell>
          </Table.Row>
        ))}
      </Table>
    </Card>
  );
}
