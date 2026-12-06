import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SkeletonTable } from "./SkeletonTable";

describe("SkeletonTable", () => {
  it("announces that it's loading", () => {
    render(<SkeletonTable columns={4} />);

    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
  });

  it("lines up with the real table: a title, then a header row and placeholder rows of `columns` cells", () => {
    const { container } = render(<SkeletonTable columns={4} rows={3} />);

    // 1 title + (1 header row + 3 rows) × 4 cells.
    expect(container.querySelectorAll(".skeleton")).toHaveLength(1 + 4 * 4);
  });

  it("stays quiet inside a page skeleton that announces loading itself", () => {
    render(<SkeletonTable columns={4} announce={false} />);

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
