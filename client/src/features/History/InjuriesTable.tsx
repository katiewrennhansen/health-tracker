import type { Injury } from "@health-tracker/shared";
import { Chip, Table } from "@heroui/react";
import { Card } from "@/ui/Card";
import { formatDate } from "@/utils/utils";

type InjuriesTableProps = {
  injuries: Injury[];
};

/** The user's injuries, newest first: when, where, how bad, and whether it's healed yet. */
export function InjuriesTable({ injuries }: InjuriesTableProps) {
  return (
    <Card title="Injuries">
      <Table variant="secondary">
        <Table.ScrollContainer>
          <Table.Content aria-label="Injuries" className="min-w-[600px]">
            <Table.Header>
              <Table.Column isRowHeader>Started</Table.Column>
              <Table.Column>Body area</Table.Column>
              <Table.Column className="text-end">Severity</Table.Column>
              <Table.Column>Ended</Table.Column>
            </Table.Header>
            <Table.Body
              className="rounded-sm"
              renderEmptyState={() => (
                <p className="py-6 text-center text-sm text-muted">
                  No injuries logged.
                </p>
              )}
            >
              {injuries.map((injury) => (
                <Table.Row key={injury.id} id={injury.id}>
                  <Table.Cell>{formatDate(injury.startDate)}</Table.Cell>
                  <Table.Cell className="capitalize">
                    {injury.bodyArea}
                  </Table.Cell>
                  <Table.Cell className="text-end">
                    {injury.severity} / 10
                  </Table.Cell>
                  <Table.Cell>
                    {injury.endDate ? (
                      formatDate(injury.endDate)
                    ) : (
                      <Chip variant="soft" color="warning" size="sm">
                        <Chip.Label>Ongoing</Chip.Label>
                      </Chip>
                    )}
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
