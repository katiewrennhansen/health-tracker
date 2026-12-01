import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Card } from "@/ui/Card";

describe("Card", () => {
  it("renders its children", () => {
    render(<Card>Card body</Card>);
    expect(screen.getByText("Card body")).toBeInTheDocument();
  });

  it("shows the title as a heading when given", () => {
    render(<Card title="Past week">Body</Card>);
    expect(screen.getByRole("heading", { name: "Past week" })).toBeVisible();
  });

  it("has no heading without a title", () => {
    render(<Card>Body</Card>);
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  });

  it("keeps its small corners and adds the given class", () => {
    const { container } = render(<Card className="h-full">Body</Card>);
    expect(container.firstElementChild).toHaveClass("rounded-sm", "h-full");
  });
});
