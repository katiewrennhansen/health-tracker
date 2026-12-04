import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { SidebarContent } from "@/components/layout/SidebarContent";

// The account menu talks to Clerk and has its own tests.
vi.mock("@/components/layout/AccountMenu", () => ({
  AccountMenu: () => <div>Account menu</div>,
}));

const renderAt = (
  path: string,
  props: { isExpanded?: boolean; onToggle?: () => void } = {},
) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <SidebarContent
        isExpanded={props.isExpanded ?? true}
        onToggle={props.onToggle ?? vi.fn()}
      />
    </MemoryRouter>,
  );

const navLinks = () =>
  within(screen.getByRole("navigation", { name: "Main" })).getAllByRole("link");

describe("SidebarContent", () => {
  it("links to every page (the Account page is reached from the account menu)", () => {
    renderAt("/dashboard");

    expect(
      navLinks().map((link) => [link.textContent, link.getAttribute("href")]),
    ).toEqual([
      ["Today", "/dashboard"],
      ["Check-in", "/check-in"],
      ["Log", "/log"],
      ["History", "/history"],
    ]);
  });

  it("marks the current page's link", () => {
    renderAt("/history");

    expect(screen.getByRole("link", { name: "History" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Today" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("hides the labels when collapsed but keeps the links named", () => {
    renderAt("/dashboard", { isExpanded: false });

    expect(screen.queryByText("Kinevo")).not.toBeInTheDocument();
    expect(navLinks().map((link) => link.textContent)).toEqual([
      "",
      "",
      "",
      "",
    ]);
    expect(screen.getByRole("link", { name: "Log" })).toBeInTheDocument();
  });

  it("collapses or expands from the toggle button", async () => {
    const onToggle = vi.fn();
    const { unmount } = renderAt("/dashboard", { onToggle });

    const collapse = screen.getByRole("button", { name: "Collapse sidebar" });
    expect(collapse).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(collapse);
    expect(onToggle).toHaveBeenCalledOnce();
    unmount();

    renderAt("/dashboard", { isExpanded: false });
    expect(
      screen.getByRole("button", { name: "Expand sidebar" }),
    ).toHaveAttribute("aria-expanded", "false");
  });
});
