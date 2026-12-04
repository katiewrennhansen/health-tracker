import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PasswordSection } from "@/features/User/PasswordSection";
import type * as Ui from "@/ui";

const clerk = vi.hoisted(() => ({
  user: { passwordEnabled: true, updatePassword: vi.fn() },
}));
vi.mock("@clerk/react", () => ({
  useUser: () => ({ user: clerk.user }),
  // Runs the action straight away, as the real hook does once the user has verified.
  useReverification: (fetcher: unknown) => fetcher,
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), danger: vi.fn() }));
vi.mock("@/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof Ui>()),
  toast,
}));

/** Password boxes aren't textboxes to assistive tech, so find them by their label. */
const passwordBox = (label: string) => screen.getByLabelText(label);

const fillNewPassword = async (password: string, confirm = password) => {
  await userEvent.type(passwordBox("New password"), password);
  await userEvent.type(passwordBox("Confirm new password"), confirm);
};

beforeEach(() => {
  vi.clearAllMocks();
  clerk.user.passwordEnabled = true;
  clerk.user.updatePassword.mockResolvedValue(clerk.user);
});

describe("PasswordSection", () => {
  it("changes the password with the current one, signing out other devices by default", async () => {
    render(<PasswordSection />);

    await userEvent.type(passwordBox("Current password"), "old-secret");
    await fillNewPassword("new-secret-123");
    await userEvent.click(
      screen.getByRole("button", { name: "Change password" }),
    );

    expect(clerk.user.updatePassword).toHaveBeenCalledWith({
      currentPassword: "old-secret",
      newPassword: "new-secret-123",
      signOutOfOtherSessions: true,
    });
    expect(toast.success).toHaveBeenCalledWith("Password changed.");
    expect(passwordBox("New password")).toHaveValue("");
  });

  it("asks for the current password before calling Clerk", async () => {
    render(<PasswordSection />);

    await fillNewPassword("new-secret-123");
    await userEvent.click(
      screen.getByRole("button", { name: "Change password" }),
    );

    expect(
      await screen.findByText("Enter your current password"),
    ).toBeInTheDocument();
    expect(clerk.user.updatePassword).not.toHaveBeenCalled();
  });

  it("catches a mismatched confirmation", async () => {
    render(<PasswordSection />);

    await userEvent.type(passwordBox("Current password"), "old-secret");
    await fillNewPassword("new-secret-123", "new-secret-124");
    await userEvent.click(
      screen.getByRole("button", { name: "Change password" }),
    );

    expect(
      await screen.findByText("The passwords don't match"),
    ).toBeInTheDocument();
    expect(clerk.user.updatePassword).not.toHaveBeenCalled();
  });

  it("lets someone without a password set one, and keeps other devices signed in if unticked", async () => {
    clerk.user.passwordEnabled = false;
    render(<PasswordSection />);

    expect(screen.queryByLabelText("Current password")).not.toBeInTheDocument();
    await fillNewPassword("new-secret-123");
    await userEvent.click(
      screen.getByRole("checkbox", { name: "Sign out of other devices" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Set password" }));

    expect(clerk.user.updatePassword).toHaveBeenCalledWith({
      newPassword: "new-secret-123",
      signOutOfOtherSessions: false,
    });
    expect(toast.success).toHaveBeenCalledWith("Password set.");
  });

  it("tells the user when Clerk rejects the change", async () => {
    clerk.user.updatePassword.mockRejectedValue(new Error("network"));
    render(<PasswordSection />);

    await userEvent.type(passwordBox("Current password"), "old-secret");
    await fillNewPassword("new-secret-123");
    await userEvent.click(
      screen.getByRole("button", { name: "Change password" }),
    );

    expect(toast.danger).toHaveBeenCalledWith(
      "Couldn't change your password. Please try again.",
    );
  });
});
