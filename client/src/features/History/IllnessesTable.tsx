import type { Illness, IllnessSymptom } from "@health-tracker/shared";
import { Chip, Table } from "@heroui/react";
import { Card } from "@/ui/Card";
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
};

/** The user's illnesses, newest first: when, how bad, the symptoms, and whether it's over yet. */
export function IllnessesTable({ illnesses }: IllnessesTableProps) {
  return (
    <Card title="Illnesses">
      <Table variant="secondary">
        <Table.ScrollContainer>
          <Table.Content aria-label="Illnesses" className="min-w-[640px]">
            <Table.Header>
              <Table.Column isRowHeader>Started</Table.Column>
              <Table.Column>Severity</Table.Column>
              <Table.Column>Symptoms</Table.Column>
              <Table.Column>Ended</Table.Column>
            </Table.Header>
            <Table.Body
              className="rounded-sm"
              renderEmptyState={() => (
                <p className="py-6 text-center text-sm text-muted">
                  No illnesses logged.
                </p>
              )}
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
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>
    </Card>
  );
}
