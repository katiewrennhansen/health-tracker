import { format, parseISO } from "date-fns";
import type { TooltipContentProps } from "recharts";
import { formatNumber } from "@/utils/utils";

type RollingLoadTooltipProps = Partial<TooltipContentProps<number, string>>;

/** The hover card on the rolling load chart: the day, and the 7-day total ending on it. */
export function RollingLoadTooltip({
  active,
  payload,
  label,
}: RollingLoadTooltipProps) {
  const total = payload?.[0]?.value;
  if (!active || typeof label !== "string" || typeof total !== "number") {
    return null;
  }

  return (
    <div className="flex flex-col gap-0.5 rounded-sm border border-border bg-surface px-3 py-2 text-sm shadow-sm">
      <span className="text-muted">
        {format(parseISO(label), "EEE, MMM d")}
      </span>
      <span className="font-semibold">{formatNumber(total)} over 7 days</span>
    </div>
  );
}
