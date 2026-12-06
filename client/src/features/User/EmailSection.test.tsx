import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EmailSection } from "@/features/User/EmailSection";
import type * as Ui from "@/ui";

// Clerk's user and email addresses, with spies for each step of the verified flow.
const clerk = vi.hoisted(() => {
  const oldAddress = {
    id: "old",
    emailAddress: "old@example.com",
    destroy: vi.fn(),
  };
  const newAddress = {
    id: "new",
    emailAddress: "new@example.com",
    prepareVerification: vi.fn(),
    attemptVerification: vi.fn(),
  };
  const user = {
    primaryEmailAddress: oldAddress,
    createEmailAddress: vi.fn(),
    update: vi.fn(),
  };
  return { oldAddress, newAddress, user };
});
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

/** Opens the form and asks Clerk to send a code to the new address. */
const sendCode = async () => {
  await userEvent.click(screen.getByRole("button", { name: "Edit email" }));
  await userEvent.type(
    screen.getByRole("textbox", { name: "New email" }),
    "new@example.com",
  );
  await userEvent.click(screen.getByRole("button", { name: "Send code" }));
};

/** Enters the emailed code and submits it. */
const enterCode = async (code: string) => {
  await userEvent.type(
    await screen.findByRole("textbox", {
      name: "Code sent to new@example.com",
    }),
    code,
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Verify and update" }),
  );
};

beforeEach(() => {
  vi.clearAllMocks();
  clerk.user.createEmailAddress.mockResolvedValue(clerk.newAddress);
  clerk.newAddress.attemptVerification.mockResolvedValue({
    ...clerk.newAddress,
    verification: { status: "verified" },
  });
});

describe("EmailSection", () => {
  it("shows the current sign-in email", () => {
    render(<EmailSection />);

    expect(screen.getByText("old@example.com")).toBeInTheDocument();
  });

  it("sends a code to the new address, then makes it the email once verified", async () => {
    render(<EmailSection />);

    await sendCode();
    expect(clerk.user.createEmailAddress).toHaveBeenCalledWith({
      email: "new@example.com",
    });
    expect(clerk.newAddress.prepareVerification).toHaveBeenCalledWith({
      strategy: "email_code",
    });

    await enterCode("123456");

    expect(clerk.newAddress.attemptVerification).toHaveBeenCalledWith({
      code: "123456",
    });
    expect(clerk.user.update).toHaveBeenCalledWith({
      primaryEmailAddressId: "new",
    });
    // The old address is removed, so it can't be used to sign in any more.
    expect(clerk.oldAddress.destroy).toHaveBeenCalledOnce();
    expect(toast.success).toHaveBeenCalledWith("Email updated.");
    expect(
      screen.getByRole("button", { name: "Edit email" }),
    ).toBeInTheDocument();
  });

  it("keeps the old email when the code isn't verified", async () => {
    clerk.newAddress.attemptVerification.mockResolvedValue({
      ...clerk.newAddress,
      verification: { status: "unverified" },
    });
    render(<EmailSection />);

    await sendCode();
    await enterCode("000000");

    expect(
      await screen.findByText("That code didn't work. Check it and try again."),
    ).toBeInTheDocument();
    expect(clerk.user.update).not.toHaveBeenCalled();
    expect(clerk.oldAddress.destroy).not.toHaveBeenCalled();
  });

  it("tells the user when the code can't be sent", async () => {
    clerk.user.createEmailAddress.mockRejectedValue(new Error("network"));
    render(<EmailSection />);

    await sendCode();

    expect(toast.danger).toHaveBeenCalledWith(
      "Couldn't send a code to that email.",
    );
    expect(clerk.newAddress.prepareVerification).not.toHaveBeenCalled();
  });

  it("checks the new address looks like an email before asking Clerk", async () => {
    render(<EmailSection />);

    await userEvent.click(screen.getByRole("button", { name: "Edit email" }));
    await userEvent.type(
      screen.getByRole("textbox", { name: "New email" }),
      "not-an-email",
    );
    await userEvent.click(screen.getByRole("button", { name: "Send code" }));

    expect(
      await screen.findByText("Enter a valid email address"),
    ).toBeInTheDocument();
    expect(clerk.user.createEmailAddress).not.toHaveBeenCalled();
  });

  it("opens the form from Edit, hiding the Edit button and the current email", async () => {
    render(<EmailSection />);

    await userEvent.click(screen.getByRole("button", { name: "Edit email" }));

    expect(
      screen.getByRole("textbox", { name: "New email" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Edit email" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("old@example.com")).not.toBeInTheDocument();
  });

  it("clears what was typed and closes on Cancel, changing nothing", async () => {
    render(<EmailSection />);
    await userEvent.click(screen.getByRole("button", { name: "Edit email" }));
    await userEvent.type(
      screen.getByRole("textbox", { name: "New email" }),
      "new@example.com",
    );

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.getByText("old@example.com")).toBeInTheDocument();
    expect(clerk.user.createEmailAddress).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Edit email" }));
    expect(screen.getByRole("textbox", { name: "New email" })).toHaveValue("");
  });
});
