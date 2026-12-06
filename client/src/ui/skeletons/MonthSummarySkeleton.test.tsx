import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MonthSummarySkeleton } from "./MonthSummarySkeleton";

describe("MonthSummarySkeleton", () => {
  it("announces that it's loading", () => {
    render(<MonthSummarySkeleton />);

    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
  });

  it("stays quiet inside a page skeleton that announces loading itself", () => {
    render(<MonthSummarySkeleton announce={false} />);

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
