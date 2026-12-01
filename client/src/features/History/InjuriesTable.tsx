import type { Injury } from "@health-tracker/shared";
import { PencilIcon, TrashIcon } from "@heroicons/react/24/solid";
import { Button, Chip, Table, toast } from "@heroui/react";
import { useInjuriesMutations } from "@/queries/useInjuriesMutations";
import { Card } from "@/ui/Card";
import { formatDate } from "@/utils/utils";

type InjuriesTableProps = {
  injuries: Injury[];
  onEdit: (injury: Injury) => void;
};

/**
 * The user's injuries, newest first: when, where, how bad, and whether it's healed yet, with
 * edit and delete buttons per row.
 */
export function InjuriesTable({ injuries, onEdit }: InjuriesTableProps) {
  const { deleteInjury } = useInjuriesMutations();

  const handleDelete = async (id: string) => {
    try {
      await deleteInjury.mutateAsync(id);
      toast.success("Injury deleted");
    } catch {
      toast.danger("Failed to delete injury");
    }
  };

  return (
    <Card title="Injuries">
      <Table variant="secondary">
        <Table.ScrollContainer>
          <Table.Content aria-label="Injuries" className="min-w-[680px]">
            <Table.Header>
              <Table.Column isRowHeader>Started</Table.Column>
              <Table.Column>Body area</Table.Column>
              <Table.Column className="text-end">Severity</Table.Column>
              <Table.Column>Ended</Table.Column>
              <Table.Column className="text-end">Actions</Table.Column>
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
                  <Table.Cell className="flex justify-end gap-2">
                    <Button
                      isIconOnly
                      aria-label={`Edit ${injury.bodyArea} injury from ${formatDate(injury.startDate)}`}
                      size="sm"
                      variant="outline"
                      onPress={() => onEdit(injury)}
                    >
                      <PencilIcon className="size-4" />
                    </Button>
                    <Button
                      isIconOnly
                      aria-label={`Delete ${injury.bodyArea} injury from ${formatDate(injury.startDate)}`}
                      size="sm"
                      variant="danger-soft"
                      onPress={() => handleDelete(injury.id)}
                      // Only the row being deleted shows as pending.
                      isPending={
                        deleteInjury.isPending &&
                        deleteInjury.variables === injury.id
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
