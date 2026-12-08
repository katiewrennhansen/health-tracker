import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AccountMenu } from "@/components/layout/AccountMenu";

const { clerk, navigate } = vi.hoisted(() => ({
  clerk: { signOut: vi.fn(() => Promise.resolve()) },
  navigate: vi.fn(),
}));
vi.mock("@clerk/react", () => ({
  useUser: () => ({ user: { hasImage: false, firstName: "Sam" } }),
  useClerk: () => clerk,
}));
vi.mock("react-router", () => ({ useNavigate: () => navigate }));

const openMenu = () =>
  userEvent.click(screen.getByRole("button", { name: "Account" }));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("AccountMenu", () => {
  it("shows the Account label only when the sidebar is expanded", () => {
    const { rerender } = render(<AccountMenu isExpanded />);
    expect(screen.getByText("Account")).toBeInTheDocument();

    rerender(<AccountMenu isExpanded={false} />);
    expect(screen.queryByText("Account")).not.toBeInTheDocument();
    // Still reachable by name when collapsed.
    expect(screen.getByRole("button", { name: "Account" })).toBeInTheDocument();
  });

  it("goes to the app's Account page from Account Details", async () => {
    render(<AccountMenu isExpanded />);
    await openMenu();

    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Account Details" }),
    );
    expect(navigate).toHaveBeenCalledWith("/user");
    expect(clerk.signOut).not.toHaveBeenCalled();
  });

  it("signs out from Sign out", async () => {
    render(<AccountMenu isExpanded />);
    await openMenu();

    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Sign out" }),
    );
    expect(clerk.signOut).toHaveBeenCalledOnce();
  });
});
