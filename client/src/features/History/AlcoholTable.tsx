import type { Alcohol } from "@health-tracker/shared";
import { PencilIcon, TrashIcon } from "@heroicons/react/24/solid";
import { Button, Table, toast } from "@heroui/react";
import { useAlcoholMutations } from "@/queries/useAlcoholMutations";
import { Card } from "@/ui/Card";
import { formatDate } from "@/utils/utils";

type AlcoholTableProps = {
  entries: Alcohol[];
  onEdit: (entry: Alcohol) => void;
};

/** The user's alcohol entries, newest first: how many drinks on which day, with edit and delete buttons. */
export function AlcoholTable({ entries, onEdit }: AlcoholTableProps) {
  const { deleteAlcohol } = useAlcoholMutations();

  const handleDelete = async (id: string) => {
    try {
      await deleteAlcohol.mutateAsync(id);
      toast.success("Alcohol entry deleted");
    } catch {
      toast.danger("Failed to delete alcohol entry");
    }
  };

  return (
    <Card title="Alcohol">
      <Table variant="secondary">
        <Table.ScrollContainer>
          <Table.Content aria-label="Alcohol" className="min-w-[400px]">
            <Table.Header>
              <Table.Column isRowHeader>Date</Table.Column>
              <Table.Column className="text-end">Drinks</Table.Column>
              <Table.Column className="text-end">Actions</Table.Column>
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
                  <Table.Cell className="flex justify-end gap-2">
                    <Button
                      isIconOnly
                      aria-label={`Edit drinks on ${formatDate(entry.date)}`}
                      size="sm"
                      variant="outline"
                      onPress={() => onEdit(entry)}
                    >
                      <PencilIcon className="size-4" />
                    </Button>
                    <Button
                      isIconOnly
                      aria-label={`Delete drinks on ${formatDate(entry.date)}`}
                      size="sm"
                      variant="danger-soft"
                      onPress={() => handleDelete(entry.id)}
                      // Only the row being deleted shows as pending.
                      isPending={
                        deleteAlcohol.isPending &&
                        deleteAlcohol.variables === entry.id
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
