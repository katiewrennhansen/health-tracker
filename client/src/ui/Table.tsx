import { Table as HeroTable } from "@heroui/react";
import clsx from "clsx";
import type { ReactNode } from "react";

/** One column of the table's header row. */
export type TableColumn = {
  label: string;
  align?: "start" | "end";
  isRowHeader?: boolean;
};

type TableProps = {
  "aria-label": string;
  columns: readonly TableColumn[];
  children: ReactNode;
  emptyMessage: string;
  contentClassName?: string;
  className?: string;
};

/**
 * A table that builds its own header from `columns` and scrolls inside itself: it fills the height
 * its parent gives it, the rows scroll within that space, and the header row stays in view. Put it
 * in a flex column with a set height (on its own, or inside a `Card` with `contentClassName="min-h-0"`).
 *
 * Pass the rows as children, using `Table.Row` and `Table.Cell`.
 */
export function Table({
  "aria-label": ariaLabel,
  columns,
  children,
  emptyMessage,
  contentClassName,
  className,
}: TableProps) {
  return (
    <HeroTable
      variant="secondary"
      className={clsx("flex min-h-0 flex-1 flex-col", className)}
    >
      <HeroTable.ScrollContainer className="min-h-0 flex-1 overflow-y-auto [&_thead]:sticky [&_thead]:top-0 [&_thead]:z-10">
        <HeroTable.Content aria-label={ariaLabel} className={contentClassName}>
          <HeroTable.Header>
            {columns.map((column) => (
              <HeroTable.Column
                key={column.label}
                id={column.label}
                isRowHeader={column.isRowHeader}
                className={clsx(column.align === "end" && "text-end")}
              >
                {column.label}
              </HeroTable.Column>
            ))}
          </HeroTable.Header>
          <HeroTable.Body
            className="rounded-sm"
            renderEmptyState={() => (
              <p className="py-6 text-center text-sm text-muted">
                {emptyMessage}
              </p>
            )}
          >
            {children}
          </HeroTable.Body>
        </HeroTable.Content>
      </HeroTable.ScrollContainer>
    </HeroTable>
  );
}

Table.Row = HeroTable.Row;
Table.Cell = HeroTable.Cell;
