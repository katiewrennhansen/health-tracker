import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Sidebar } from "@/components/layout/Sidebar";

const screenSize = vi.hoisted(() => ({ isDesktop: true }));
vi.mock("@/hooks/useMediaQuery", () => ({
  useMediaQuery: () => screenSize.isDesktop,
}));

// The real content has its own tests; the stand-in shows how it's drawn and can be toggled.
vi.mock("@/components/layout/SidebarContent", () => ({
  SidebarContent: ({
    isExpanded,
    onToggle,
  }: {
    isExpanded: boolean;
    onToggle: () => void;
  }) => (
    <button onClick={onToggle}>
      {isExpanded ? "Expanded" : "Collapsed"} sidebar
    </button>
  ),
}));

beforeEach(() => {
  screenSize.isDesktop = true;
});

describe("Sidebar", () => {
  it("starts expanded on desktop and collapses from the toggle", async () => {
    render(<Sidebar />);

    await userEvent.click(
      screen.getByRole("button", { name: "Expanded sidebar" }),
    );
    expect(
      screen.getByRole("button", { name: "Collapsed sidebar" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("is collapsed on phones, and the toggle opens the menu drawer", async () => {
    screenSize.isDesktop = false;
    render(<Sidebar />);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Collapsed sidebar" }),
    );

    const drawer = await screen.findByRole("dialog", { name: "Menu" });
    expect(drawer).toHaveTextContent("Expanded sidebar");
  });
});
