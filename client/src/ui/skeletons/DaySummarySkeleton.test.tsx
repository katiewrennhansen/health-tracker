import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DaySummarySkeleton } from "./DaySummarySkeleton";

describe("DaySummarySkeleton", () => {
  it("announces that it's loading", () => {
    render(<DaySummarySkeleton />);

    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
  });

  it("stays quiet inside a page skeleton that announces loading itself", () => {
    render(<DaySummarySkeleton announce={false} />);

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
