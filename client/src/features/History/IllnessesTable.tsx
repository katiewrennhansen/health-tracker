import type { Illness, IllnessSymptom } from "@health-tracker/shared";
import { PencilIcon, TrashIcon } from "@heroicons/react/24/solid";
import { Button, Chip, toast } from "@heroui/react";
import { useIllnessesMutations } from "@/queries/useIllnessesMutations";
import { Card, type TableColumn, Table } from "@/ui";
import { capitalize, formatDate } from "@/utils/utils";

const symptomLabels: Record<IllnessSymptom, string> = {
  fever: "Fever",
  cough: "Cough",
  fatigue: "Fatigue",
  headache: "Headache",
  sore_throat: "Sore throat",
  shortness_of_breath: "Shortness of breath",
  other: "Other",
};

type IllnessesTableProps = {
  illnesses: Illness[];
  onEdit: (illness: Illness) => void;
};

const columns: readonly TableColumn[] = [
  { label: "Started", isRowHeader: true },
  { label: "Severity" },
  { label: "Symptoms" },
  { label: "Ended" },
  { label: "Actions", align: "end" },
];

/**
 * The user's illnesses, newest first: when, how bad, the symptoms, and whether it's over yet,
 * with edit and delete buttons per row.
 */
export function IllnessesTable({ illnesses, onEdit }: IllnessesTableProps) {
  const { deleteIllness } = useIllnessesMutations();

  const handleDelete = async (id: string) => {
    try {
      await deleteIllness.mutateAsync(id);
      toast.success("Illness deleted");
    } catch {
      toast.danger("Failed to delete illness");
    }
  };

  return (
    <Card
      title="Illnesses"
      className="min-h-72 flex-1"
      contentClassName="min-h-0"
    >
      <Table
        aria-label="Illnesses"
        columns={columns}
        emptyMessage="No illnesses logged."
        contentClassName="min-w-[720px]"
      >
        {illnesses.map((illness) => (
          <Table.Row key={illness.id} id={illness.id}>
            <Table.Cell>{formatDate(illness.startDate)}</Table.Cell>
            <Table.Cell>{capitalize(illness.severity)}</Table.Cell>
            <Table.Cell>
              {illness.symptoms
                .map((symptom) => symptomLabels[symptom])
                .join(", ")}
            </Table.Cell>
            <Table.Cell>
              {illness.endDate ? (
                formatDate(illness.endDate)
              ) : (
                <Chip variant="soft" color="warning" size="sm">
                  <Chip.Label>Ongoing</Chip.Label>
                </Chip>
              )}
            </Table.Cell>
            <Table.Cell className="flex justify-end gap-2">
              <Button
                isIconOnly
                aria-label={`Edit illness from ${formatDate(illness.startDate)}`}
                size="sm"
                variant="outline"
                onPress={() => onEdit(illness)}
              >
                <PencilIcon className="size-4" />
              </Button>
              <Button
                isIconOnly
                aria-label={`Delete illness from ${formatDate(illness.startDate)}`}
                size="sm"
                variant="danger-soft"
                onPress={() => handleDelete(illness.id)}
                isPending={
                  deleteIllness.isPending &&
                  deleteIllness.variables === illness.id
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
