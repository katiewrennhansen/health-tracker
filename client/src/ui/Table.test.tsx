import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Table, type TableColumn, type TableLoadMore } from "./Table";

const columns: readonly TableColumn[] = [
  { label: "Day", isRowHeader: true },
  { label: "Sleep", align: "end" },
];

const renderTable = (rows: { id: string; day: string; sleep: string }[]) =>
  render(
    <Table
      aria-label="Check-ins"
      columns={columns}
      emptyMessage="No check-ins yet."
      contentClassName="min-w-[400px]"
    >
      {rows.map((row) => (
        <Table.Row key={row.id} id={row.id}>
          <Table.Cell>{row.day}</Table.Cell>
          <Table.Cell>{row.sleep}</Table.Cell>
        </Table.Row>
      ))}
    </Table>,
  );

describe("Table", () => {
  it("builds the header from `columns` and renders the rows passed in", () => {
    renderTable([{ id: "1", day: "Mon", sleep: "7.5 h" }]);

    expect(screen.getByRole("grid", { name: "Check-ins" })).toBeInTheDocument();
    expect(
      screen.getByRole("columnheader", { name: "Day" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("rowheader", { name: "Mon" })).toBeInTheDocument();
    expect(screen.getByRole("gridcell", { name: "7.5 h" })).toBeInTheDocument();
  });

  it("right-aligns columns with align: end", () => {
    renderTable([]);
    expect(screen.getByRole("columnheader", { name: "Sleep" })).toHaveClass(
      "text-end",
    );
    expect(screen.getByRole("columnheader", { name: "Day" })).not.toHaveClass(
      "text-end",
    );
  });

  it("shows the empty message when there are no rows", () => {
    renderTable([]);
    expect(screen.getByText("No check-ins yet.")).toBeInTheDocument();
  });

  it("shows the error message in place of the empty message when there's an error", () => {
    render(
      <Table
        aria-label="Check-ins"
        columns={columns}
        emptyMessage="No check-ins yet."
        error={new Error("500")}
        errorMessage="Unable to load your check-ins."
      >
        {/* A failed load has no rows. */}
        {[]}
      </Table>,
    );

    expect(screen.getByText("Unable to load your check-ins.")).toHaveClass(
      "text-danger",
    );
    expect(screen.queryByText("No check-ins yet.")).not.toBeInTheDocument();
  });

  it("shows the rows, not the error message, when there's no error", () => {
    render(
      <Table
        aria-label="Check-ins"
        columns={columns}
        emptyMessage="No check-ins yet."
        error={null}
        errorMessage="Unable to load your check-ins."
      >
        <Table.Row id="r1">
          <Table.Cell>Mon</Table.Cell>
          <Table.Cell>7.5 h</Table.Cell>
        </Table.Row>
      </Table>,
    );

    expect(screen.getByRole("rowheader", { name: "Mon" })).toBeInTheDocument();
    expect(
      screen.queryByText("Unable to load your check-ins."),
    ).not.toBeInTheDocument();
  });

  it("scrolls the rows inside itself, with the header row kept in view", () => {
    renderTable([{ id: "1", day: "Mon", sleep: "7.5 h" }]);
    const table = screen.getByRole("grid", { name: "Check-ins" });
    expect(table).toHaveClass("min-w-[400px]");
    expect(table.closest(".table__scroll-container")).toHaveClass(
      "overflow-y-auto",
      "[&_thead]:sticky",
    );
  });

  describe("with loadMore", () => {
    const retry = vi.fn();
    const renderLoading = (loadMore: Partial<TableLoadMore>) => {
      const watchEnd = vi.fn();
      render(
        <Table
          aria-label="Workouts"
          columns={[{ label: "Date", isRowHeader: true }]}
          emptyMessage="Nothing yet."
          loadMore={{
            watchEnd,
            hasNextPage: false,
            isFetchingNextPage: false,
            isFetchNextPageError: false,
            retry,
            ...loadMore,
          }}
        >
          <Table.Row id="r1">
            <Table.Cell>Nov 20</Table.Cell>
          </Table.Row>
        </Table>,
      );
      return watchEnd;
    };

    it("puts the marker under the rows, inside the scrolling area, while there are more pages", () => {
      const watchEnd = renderLoading({ hasNextPage: true });

      const marker = watchEnd.mock.lastCall?.[0] as HTMLElement;
      expect(marker.closest(".overflow-y-auto")).toContainElement(
        screen.getByRole("grid"),
      );
      expect(
        screen.getByRole("grid").compareDocumentPosition(marker) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it("shows a small spinner while the next page loads", () => {
      renderLoading({ hasNextPage: true, isFetchingNextPage: true });

      expect(
        screen.getByRole("status", { name: "Loading" }),
      ).toBeInTheDocument();
    });

    it("has no marker once everything is loaded", () => {
      const watchEnd = renderLoading({ hasNextPage: false });

      expect(watchEnd).not.toHaveBeenCalled();
    });

    it("keeps the loaded rows when the next page fails, and offers to try again", async () => {
      const watchEnd = renderLoading({
        hasNextPage: true,
        isFetchNextPageError: true,
      });

      expect(
        screen.getByRole("rowheader", { name: "Nov 20" }),
      ).toBeInTheDocument();
      expect(screen.getByText("Couldn't load more.")).toBeInTheDocument();
      // No marker, so a failing page isn't requested again and again.
      expect(watchEnd).not.toHaveBeenCalled();

      await userEvent.click(screen.getByRole("button", { name: "Try again" }));
      expect(retry).toHaveBeenCalledOnce();
    });
  });
});
