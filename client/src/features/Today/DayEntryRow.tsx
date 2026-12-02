import {
  BeakerIcon,
  BoltIcon,
  FaceFrownIcon,
  GlobeAltIcon,
  PlusCircleIcon,
} from "@heroicons/react/24/outline";
import clsx from "clsx";
import type { ComponentType, SVGProps } from "react";
import { Button } from "@/ui";
import type { DayEntry } from "@/utils/daySummaryUtils";

/** Icon and tile colour for each kind of entry. */
const kinds: Record<
  DayEntry["kind"],
  { icon: ComponentType<SVGProps<SVGSVGElement>>; tile: string }
> = {
  workout: { icon: BoltIcon, tile: "bg-accent-soft text-accent" },
  alcohol: { icon: BeakerIcon, tile: "bg-default text-foreground" },
  travel: { icon: GlobeAltIcon, tile: "bg-success-soft text-success" },
  illness: { icon: FaceFrownIcon, tile: "bg-danger-soft text-danger" },
  injury: { icon: PlusCircleIcon, tile: "bg-warning-soft text-warning" },
};

type DayEntryRowProps = {
  entry: DayEntry;
  onEdit: () => void;
};

/** One thing logged for the day: an icon, what it was, a detail line and an Edit button. */
export function DayEntryRow({ entry, onEdit }: DayEntryRowProps) {
  const { icon: Icon, tile } = kinds[entry.kind];

  return (
    <li className="flex items-center gap-3 py-3">
      <span
        className={clsx(
          "flex size-10 shrink-0 items-center justify-center rounded-sm",
          tile,
        )}
      >
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-xs font-medium tracking-wide text-muted uppercase">
          {entry.title}
        </span>
        <span className="text-sm text-muted">{entry.detail}</span>
      </div>
      <Button
        size="sm"
        variant="ghost"
        aria-label={`Edit ${entry.title}`}
        onPress={onEdit}
      >
        Edit
      </Button>
    </li>
  );
}
