import type { Travel } from "@health-tracker/shared";
import { PencilIcon, TrashIcon } from "@heroicons/react/24/solid";
import { Button, Chip, Table, toast } from "@heroui/react";
import { useTravelMutations } from "@/queries/useTravelMutations";
import { Card } from "@/ui/Card";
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
    <Card title="Trips">
      <Table variant="secondary">
        <Table.ScrollContainer>
          <Table.Content aria-label="Trips" className="min-w-[760px]">
            <Table.Header>
              <Table.Column isRowHeader>Destination</Table.Column>
              <Table.Column>Leaving</Table.Column>
              <Table.Column>Back</Table.Column>
              <Table.Column className="text-end">Altitude</Table.Column>
              <Table.Column className="text-end">Time zone</Table.Column>
              <Table.Column className="text-end">Actions</Table.Column>
            </Table.Header>
            <Table.Body
              className="rounded-sm"
              renderEmptyState={() => (
                <p className="py-6 text-center text-sm text-muted">
                  No trips logged.
                </p>
              )}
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
                      // Only the row being deleted shows as pending.
                      isPending={
                        deleteTravel.isPending &&
                        deleteTravel.variables === trip.id
                      }
                    >
                      <TrashIcon className="size-4" />
                    </Button>
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>
    </Card>
  );
}
