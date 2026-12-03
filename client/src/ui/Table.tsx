import { Table as HeroTable, Spinner } from "@heroui/react";
import clsx from "clsx";
import type { ReactNode } from "react";

/** One column of the table's header row. */
export type TableColumn = {
  label: string;
  align?: "start" | "end";
  isRowHeader?: boolean;
};

/** What a table needs to load more rows as it's scrolled, e.g. from `usePaginatedActivities`. */
export type TableLoadMore = {
  /**
   * A callback ref the Table puts on a marker under the rows; it watches the marker and loads the
   * next page when it scrolls into view. (Not called `ref`, which the React lint takes for a useRef.)
   */
  watchEnd: (element: HTMLElement | null) => void;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
};

type TableProps = {
  "aria-label": string;
  columns: readonly TableColumn[];
  children: ReactNode;
  emptyMessage: string;
  /**
   * For an infinitely scrolling table: while there are more pages, a marker under the rows loads
   * the next one when scrolled into view, with a small spinner while it loads.
   */
  loadMore?: TableLoadMore;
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
  loadMore,
  contentClassName,
  className,
}: TableProps) {
  // Separate values, so only `watchEnd` is treated as a ref by React's lint rules.
  const { watchEnd, hasNextPage, isFetchingNextPage }: Partial<TableLoadMore> =
    loadMore ?? {};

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
        {/* Inside the scrolling area, so it comes into view at the end of the rows. */}
        {hasNextPage && (
          <div ref={watchEnd} className="flex justify-center py-3">
            {isFetchingNextPage && <Spinner size="sm" />}
          </div>
        )}
      </HeroTable.ScrollContainer>
    </HeroTable>
  );
}

Table.Row = HeroTable.Row;
Table.Cell = HeroTable.Cell;
