import type { Travel } from "@health-tracker/shared";
import { PencilIcon, TrashIcon } from "@heroicons/react/24/solid";
import { Button, Chip, toast } from "@heroui/react";
import { useState } from "react";
import { usePaginatedTravel } from "@/queries/usePaginatedTravel";
import { TravelModal } from "@/components/TravelModal";
import { useTravelMutations } from "@/queries/useTravelMutations";
import { Card, SkeletonTable, Table, type TableColumn } from "@/ui";
import { type DateRange, formatDate } from "@/utils/utils";

type TripsTableProps = {
  /** Only entries in this range (`YYYY-MM-DD`, inclusive); empty ends mean no limit. */
  dates: DateRange;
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
export function TripsTable({ dates }: TripsTableProps) {
  const {
    items: trips,
    isPending,
    error,
    loadMore,
  } = usePaginatedTravel(dates);
  // The row being edited, if any; its modal shows while this is set.
  const [editing, setEditing] = useState<Travel>();
  const { deleteTravel } = useTravelMutations();

  const handleDelete = async (id: string) => {
    try {
      await deleteTravel.mutateAsync(id);
      toast.success("Trip deleted");
    } catch {
      toast.danger("Failed to delete trip");
    }
  };

  if (isPending) {
    return (
      <SkeletonTable columns={columns.length} className="min-h-72 flex-1" />
    );
  }
  if (error) {
    return <p className="text-danger">Unable to load your trips.</p>;
  }

  return (
    <>
      <Card
        title="Trips"
        className="min-h-72 flex-1"
        contentClassName="min-h-0"
      >
        <Table
          aria-label="Trips"
          columns={columns}
          emptyMessage="No trips logged."
          contentClassName="min-w-[760px]"
          loadMore={loadMore}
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
                  onPress={() => setEditing(trip)}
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
      {editing && (
        <TravelModal trip={editing} onClose={() => setEditing(undefined)} />
      )}
    </>
  );
}
