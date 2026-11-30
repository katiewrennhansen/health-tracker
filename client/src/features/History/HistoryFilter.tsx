import { type Key, ToggleButton, ToggleButtonGroup } from "@heroui/react";
import clsx from "clsx";

export type HistoryView =
  "workouts" | "alcohol" | "illnesses" | "injuries" | "trips";

/** Menu options, in order, with the colour of each one's dot. Add more as their tables are built. */
const views: readonly { value: HistoryView; label: string; dot: string }[] = [
  { value: "workouts", label: "Workouts", dot: "bg-accent" },
  { value: "alcohol", label: "Alcohol", dot: "bg-default-foreground" },
  { value: "illnesses", label: "Illness", dot: "bg-danger" },
  { value: "injuries", label: "Injury", dot: "bg-warning" },
  { value: "trips", label: "Travel", dot: "bg-success" },
];

type HistoryFilterProps = {
  value: HistoryView;
  onChange: (value: HistoryView) => void;
};

/** Pill menu above the History table that picks which kind of entry to show. */
export function HistoryFilter({ value, onChange }: HistoryFilterProps) {
  const handleSelectionChange = (keys: Set<Key>) => {
    const [key] = keys;
    // Look the key up in `views` rather than casting it, so only real options reach the page.
    const view = views.find((v) => v.value === key);
    if (view) onChange(view.value);
  };

  return (
    <ToggleButtonGroup
      aria-label="Show"
      selectionMode="single"
      disallowEmptySelection
      isDetached
      selectedKeys={new Set([value])}
      onSelectionChange={handleSelectionChange}
      className="flex-wrap gap-2"
    >
      {views.map((view) => (
        <ToggleButton
          key={view.value}
          id={view.value}
          className="gap-2 rounded-full border border-border bg-surface px-4 data-selected:border-foreground data-selected:bg-foreground data-selected:text-background"
        >
          <span
            className={clsx("size-2 shrink-0 rounded-full", view.dot)}
            aria-hidden
          />
          {view.label}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
