import type { Alcohol } from "@health-tracker/shared";
import { PencilIcon, TrashIcon } from "@heroicons/react/24/solid";
import { Button, toast } from "@heroui/react";
import { useState } from "react";
import { usePaginatedAlcohol } from "@/queries/usePaginatedAlcohol";
import { AlcoholModal } from "@/components/AlcoholModal";
import { useAlcoholMutations } from "@/queries/useAlcoholMutations";
import { Card, SkeletonTable, Table, type TableColumn } from "@/ui";
import { type DateRange, formatDate } from "@/utils/utils";

type AlcoholTableProps = {
  /** Only entries in this range (`YYYY-MM-DD`, inclusive); empty ends mean no limit. */
  dates: DateRange;
};

const columns: readonly TableColumn[] = [
  { label: "Date", isRowHeader: true },
  { label: "Drinks", align: "end" },
  { label: "Actions", align: "end" },
];

/** The user's alcohol entries, newest first: how many drinks on which day, with edit and delete buttons. */
export function AlcoholTable({ dates }: AlcoholTableProps) {
  const {
    items: entries,
    isPending,
    error,
    loadMore,
  } = usePaginatedAlcohol(dates);
  // The row being edited, if any; its modal shows while this is set.
  const [editing, setEditing] = useState<Alcohol>();
  const { deleteAlcohol } = useAlcoholMutations();

  const handleDelete = async (id: string) => {
    try {
      await deleteAlcohol.mutateAsync(id);
      toast.success("Alcohol entry deleted");
    } catch {
      toast.danger("Failed to delete alcohol entry");
    }
  };

  if (isPending) {
    return (
      <SkeletonTable columns={columns.length} className="min-h-72 flex-1" />
    );
  }
  if (error) {
    return <p className="text-danger">Unable to load your alcohol entries.</p>;
  }

  return (
    <>
      <Card
        title="Alcohol"
        className="min-h-72 flex-1"
        contentClassName="min-h-0"
      >
        <Table
          aria-label="Alcohol"
          columns={columns}
          emptyMessage="No drinks logged."
          contentClassName="min-w-[400px]"
          loadMore={loadMore}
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
                  onPress={() => setEditing(entry)}
                >
                  <PencilIcon className="size-4" />
                </Button>
                <Button
                  isIconOnly
                  aria-label={`Delete drinks on ${formatDate(entry.date)}`}
                  size="sm"
                  variant="danger-soft"
                  onPress={() => handleDelete(entry.id)}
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
        </Table>
      </Card>
      {editing && (
        <AlcoholModal entry={editing} onClose={() => setEditing(undefined)} />
      )}
    </>
  );
}
