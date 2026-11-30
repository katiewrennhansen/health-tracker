import type { Alcohol } from "@health-tracker/shared";
import { Table } from "@heroui/react";
import { Card } from "@/ui/Card";
import { formatDate } from "@/utils/utils";

type AlcoholTableProps = {
  entries: Alcohol[];
};

/** The user's alcohol entries, newest first: how many drinks on which day. */
export function AlcoholTable({ entries }: AlcoholTableProps) {
  return (
    <Card title="Alcohol">
      <Table variant="secondary">
        <Table.ScrollContainer>
          <Table.Content aria-label="Alcohol" className="min-w-[400px]">
            <Table.Header>
              <Table.Column isRowHeader>Date</Table.Column>
              <Table.Column className="text-end">Drinks</Table.Column>
            </Table.Header>
            <Table.Body
              className="rounded-sm"
              renderEmptyState={() => (
                <p className="py-6 text-center text-sm text-muted">
                  No drinks logged.
                </p>
              )}
            >
              {entries.map((entry) => (
                <Table.Row key={entry.id} id={entry.id}>
                  <Table.Cell>{formatDate(entry.date)}</Table.Cell>
                  <Table.Cell className="text-end">{entry.drinks}</Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>
    </Card>
  );
}
