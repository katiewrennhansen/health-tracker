import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SectionLabel } from "./SectionLabel";

describe("SectionLabel", () => {
  it("renders a muted uppercase paragraph by default", () => {
    render(<SectionLabel>Check-in</SectionLabel>);
    const label = screen.getByText("Check-in");

    expect(label.tagName).toBe("P");
    expect(label).toHaveClass("text-xs", "text-muted", "uppercase");
  });

  it("can be a heading, for a card's title", () => {
    render(<SectionLabel as="h2">Week so far</SectionLabel>);

    expect(
      screen.getByRole("heading", { level: 2, name: "Week so far" }),
    ).toBeInTheDocument();
  });

  it("adds extra classes after its own", () => {
    render(<SectionLabel className="mt-2">Total</SectionLabel>);

    expect(screen.getByText("Total")).toHaveClass("uppercase", "mt-2");
  });
});
