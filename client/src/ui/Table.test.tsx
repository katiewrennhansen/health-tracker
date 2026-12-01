import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Table } from "./Table";

const renderTable = (className?: string) =>
  render(
    <Table className={className}>
      <Table.Content aria-label="Check-ins">
        <Table.Header>
          <Table.Column isRowHeader>Day</Table.Column>
          <Table.Column>Sleep</Table.Column>
        </Table.Header>
        <Table.Body>
          <Table.Row id="1">
            <Table.Cell>Mon</Table.Cell>
            <Table.Cell>7.5 h</Table.Cell>
          </Table.Row>
        </Table.Body>
      </Table.Content>
    </Table>,
  );

describe("Table", () => {
  it("renders the header and rows through its compound parts", () => {
    renderTable();
    expect(screen.getByRole("grid", { name: "Check-ins" })).toBeInTheDocument();
    expect(
      screen.getByRole("columnheader", { name: "Sleep" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("rowheader", { name: "Mon" })).toBeInTheDocument();
    expect(screen.getByRole("gridcell", { name: "7.5 h" })).toBeInTheDocument();
  });

  it("scrolls the rows inside itself, with the header row kept in view", () => {
    renderTable();
    const scrollArea = screen
      .getByRole("grid", { name: "Check-ins" })
      .closest(".table__scroll-container");
    expect(scrollArea).toHaveClass("overflow-y-auto", "[&_thead]:sticky");
  });

  it("fills its parent's height and keeps any extra classes", () => {
    const { container } = renderTable("rounded-none");
    expect(container.firstElementChild).toHaveClass(
      "flex",
      "flex-1",
      "min-h-0",
      "rounded-none",
    );
  });
});
