import { Tooltip } from "@heroui/react";
import type { ReactNode } from "react";

type CollapsedTooltipProps = {
  label: string;
  isCollapsed: boolean;
  children: ReactNode;
};

/** Shows `label` on hover or focus, but only while the sidebar is collapsed and the label is hidden. */
export function CollapsedTooltip({
  label,
  isCollapsed,
  children,
}: CollapsedTooltipProps) {
  return (
    <Tooltip delay={300} isDisabled={!isCollapsed}>
      {/* HeroUI's trigger is inline-block (as wide as its content); fill the row instead. */}
      <Tooltip.Trigger className="block w-full">{children}</Tooltip.Trigger>
      <Tooltip.Content placement="right">{label}</Tooltip.Content>
    </Tooltip>
  );
}
