import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { CollapsedTooltip } from "@/components/CollapsedTooltip";

const renderTooltip = (isCollapsed: boolean) =>
  render(
    <CollapsedTooltip label="History" isCollapsed={isCollapsed}>
      <a href="/history">Icon</a>
    </CollapsedTooltip>,
  );

describe("CollapsedTooltip", () => {
  it("shows the label on focus while collapsed", async () => {
    renderTooltip(true);

    await userEvent.tab();
    expect(await screen.findByRole("tooltip")).toHaveTextContent("History");
  });

  it("shows nothing while expanded, since the label is already visible", async () => {
    renderTooltip(false);

    await userEvent.tab();
    expect(screen.getByRole("link", { name: "Icon" })).toBeVisible();
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });
});
