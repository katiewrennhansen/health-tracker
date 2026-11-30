import type { Travel } from "@health-tracker/shared";
import { Chip, Table } from "@heroui/react";
import { Card } from "@/ui/Card";
import { formatDate } from "@/utils/utils";

type TripsTableProps = {
  trips: Travel[];
};

/** Hours as "+5 h" or "−3 h" (a real minus sign), or "—" when not given. */
const timeZoneText = (shift: number | null) =>
  shift === null || shift === 0
    ? "—"
    : `${shift > 0 ? "+" : "−"}${Math.abs(shift)} h`;

/** The user's trips, newest first: where, when, and the altitude and time zone change. */
export function TripsTable({ trips }: TripsTableProps) {
  return (
    <Card title="Trips">
      <Table variant="secondary">
        <Table.ScrollContainer>
          <Table.Content aria-label="Trips" className="min-w-[640px]">
            <Table.Header>
              <Table.Column isRowHeader>Destination</Table.Column>
              <Table.Column>Leaving</Table.Column>
              <Table.Column>Back</Table.Column>
              <Table.Column className="text-end">Altitude</Table.Column>
              <Table.Column className="text-end">Time zone</Table.Column>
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
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>
    </Card>
  );
}
