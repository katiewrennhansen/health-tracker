import { Table as HeroTable } from "@heroui/react";
import clsx from "clsx";
import type { ComponentProps, ReactNode } from "react";

type ScrollableTableProps = Omit<
  ComponentProps<typeof HeroTable>,
  "children"
> & {
  /** The table's `Table.Content` (header and body). */
  children: ReactNode;
};

/**
 * A HeroUI table that scrolls inside itself: it fills the height its parent gives it, the rows
 * scroll within that space, and the column headers stay in view. Put it in a flex column with a
 * set height (on its own, or inside a `Card` with `contentClassName="min-h-0"`).
 *
 * Uses the same parts as HeroUI's table (`Table.Content`, `Table.Header`, `Table.Column`,
 * `Table.Body`, `Table.Row`, `Table.Cell`); no scroll container is needed.
 */
export function Table({
  children,
  className,
  variant = "secondary",
  ...props
}: ScrollableTableProps) {
  return (
    <HeroTable
      {...props}
      variant={variant}
      // HeroUI's table root is `display: table`; a flex column lets the scroll area take the space.
      className={clsx("flex min-h-0 flex-1 flex-col", className)}
    >
      <HeroTable.ScrollContainer className="min-h-0 flex-1 overflow-y-auto [&_thead]:sticky [&_thead]:top-0 [&_thead]:z-10">
        {children}
      </HeroTable.ScrollContainer>
    </HeroTable>
  );
}

Table.Content = HeroTable.Content;
Table.Header = HeroTable.Header;
Table.Column = HeroTable.Column;
Table.Body = HeroTable.Body;
Table.Row = HeroTable.Row;
Table.Cell = HeroTable.Cell;
