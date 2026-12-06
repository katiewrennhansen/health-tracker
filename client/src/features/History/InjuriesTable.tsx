import type { Injury } from "@health-tracker/shared";
import { PencilIcon, TrashIcon } from "@heroicons/react/24/solid";
import { Button, Chip, toast } from "@heroui/react";
import { useState } from "react";
import { usePaginatedInjuries } from "@/queries/usePaginatedInjuries";
import { InjuryModal } from "@/components/InjuryModal";
import { useInjuriesMutations } from "@/queries/useInjuriesMutations";
import { Card, SkeletonTable, Table, type TableColumn } from "@/ui";
import { type DateRange, formatDate } from "@/utils/utils";

type InjuriesTableProps = {
  /** Only entries in this range (`YYYY-MM-DD`, inclusive); empty ends mean no limit. */
  dates: DateRange;
};

const columns: readonly TableColumn[] = [
  { label: "Started", isRowHeader: true },
  { label: "Body area" },
  { label: "Severity", align: "end" },
  { label: "Ended" },
  { label: "Actions", align: "end" },
];

/**
 * The user's injuries, newest first: when, where, how bad, and whether it's healed yet, with
 * edit and delete buttons per row.
 */
export function InjuriesTable({ dates }: InjuriesTableProps) {
  const {
    items: injuries,
    isPending,
    error,
    loadMore,
  } = usePaginatedInjuries(dates);
  // The row being edited, if any; its modal shows while this is set.
  const [editing, setEditing] = useState<Injury>();
  const { deleteInjury } = useInjuriesMutations();

  const handleDelete = async (id: string) => {
    try {
      await deleteInjury.mutateAsync(id);
      toast.success("Injury deleted");
    } catch {
      toast.danger("Failed to delete injury");
    }
  };

  if (isPending) {
    return (
      <SkeletonTable columns={columns.length} className="min-h-72 flex-1" />
    );
  }
  if (error) {
    return <p className="text-danger">Unable to load your injuries.</p>;
  }

  return (
    <>
      <Card
        title="Injuries"
        className="min-h-72 flex-1"
        contentClassName="min-h-0"
      >
        <Table
          aria-label="Injuries"
          columns={columns}
          emptyMessage="No injuries logged."
          contentClassName="min-w-[680px]"
          loadMore={loadMore}
        >
          {injuries.map((injury) => (
            <Table.Row key={injury.id} id={injury.id}>
              <Table.Cell>{formatDate(injury.startDate)}</Table.Cell>
              <Table.Cell className="capitalize">{injury.bodyArea}</Table.Cell>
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
                  onPress={() => setEditing(injury)}
                >
                  <PencilIcon className="size-4" />
                </Button>
                <Button
                  isIconOnly
                  aria-label={`Delete ${injury.bodyArea} injury from ${formatDate(injury.startDate)}`}
                  size="sm"
                  variant="danger-soft"
                  onPress={() => handleDelete(injury.id)}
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
        </Table>
      </Card>
      {editing && (
        <InjuryModal injury={editing} onClose={() => setEditing(undefined)} />
      )}
    </>
  );
}
