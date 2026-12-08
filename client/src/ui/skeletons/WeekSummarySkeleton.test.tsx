import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { WeekSummarySkeleton } from "./WeekSummarySkeleton";

describe("WeekSummarySkeleton", () => {
  it("announces that it's loading", () => {
    render(<WeekSummarySkeleton />);

    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
  });

  it("stays quiet inside a page skeleton that announces loading itself", () => {
    render(<WeekSummarySkeleton announce={false} />);

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
