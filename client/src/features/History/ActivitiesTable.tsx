import type { Activity } from "@health-tracker/shared";
import { PencilIcon, TrashIcon } from "@heroicons/react/24/solid";
import { Button, toast } from "@heroui/react";
import { Card, type TableColumn, Table } from "@/ui";
import { useActivitiesMutation } from "@/queries/useActivitiesMutations";
import { formatDate } from "@/utils/utils";

type ActivitiesTableProps = {
  activities: Activity[];
  handleOpenActivityModal: (activity: Activity) => void;
};

const columns: readonly TableColumn[] = [
  { label: "Date", isRowHeader: true },
  { label: "Type" },
  { label: "Duration", align: "end" },
  { label: "Effort", align: "end" },
  { label: "Actions", align: "end" },
];

/** The user's activities in a card, one row each, with edit and delete buttons per row. */
export function ActivitiesTable({
  activities,
  handleOpenActivityModal,
}: ActivitiesTableProps) {
  const { deleteActivity } = useActivitiesMutation();

  const handleDelete = async (id: string) => {
    try {
      await deleteActivity.mutateAsync(id);
      toast.success("Activity deleted");
    } catch {
      toast.danger("Failed to delete activity");
    }
  };

  return (
    <Card
      title="Activities"
      className="min-h-72 flex-1"
      contentClassName="min-h-0"
    >
      <Table
        aria-label="Activities"
        columns={columns}
        emptyMessage="No activities yet."
        contentClassName="min-w-[600px]"
      >
        {activities.map((activity) => (
          <Table.Row key={activity.id} id={activity.id}>
            <Table.Cell>{formatDate(activity.date)}</Table.Cell>
            <Table.Cell className="capitalize">{activity.type}</Table.Cell>
            <Table.Cell className="text-end">
              {activity.durationMinutes} min
            </Table.Cell>
            <Table.Cell className="text-end">{activity.effort} / 10</Table.Cell>
            <Table.Cell className="flex justify-end gap-2">
              <Button
                isIconOnly
                aria-label={`Edit ${activity.type} on ${activity.date}`}
                size="sm"
                variant="outline"
                onPress={() => handleOpenActivityModal(activity)}
              >
                <PencilIcon className="size-4" />
              </Button>
              <Button
                isIconOnly
                aria-label={`Delete ${activity.type} on ${activity.date}`}
                size="sm"
                variant="danger-soft"
                onPress={() => handleDelete(activity.id)}
                isPending={
                  deleteActivity.isPending &&
                  deleteActivity.variables === activity.id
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
