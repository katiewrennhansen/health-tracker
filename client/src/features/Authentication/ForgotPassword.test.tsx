import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ForgotPassword } from "@/features/Authentication/ForgotPassword";
import type * as Ui from "@/ui";

const signIn = vi.hoisted(() => ({
  status: "needs_identifier",
  create: vi.fn(),
  finalize: vi.fn(),
  resetPasswordEmailCode: {
    sendCode: vi.fn(),
    verifyCode: vi.fn(),
    submitPassword: vi.fn(),
  },
}));
vi.mock("@clerk/react", () => ({
  useSignIn: () => ({ signIn, fetchStatus: "idle", errors: {} }),
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), danger: vi.fn() }));
vi.mock("@/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof Ui>()),
  toast,
}));

const ok = { error: null };

beforeEach(() => {
  vi.clearAllMocks();
  signIn.status = "needs_identifier";
  signIn.create.mockResolvedValue(ok);
  signIn.resetPasswordEmailCode.sendCode.mockResolvedValue(ok);
  signIn.resetPasswordEmailCode.verifyCode.mockImplementation(() => {
    signIn.status = "needs_new_password";
    return Promise.resolve(ok);
  });
  signIn.resetPasswordEmailCode.submitPassword.mockImplementation(() => {
    signIn.status = "complete";
    return Promise.resolve(ok);
  });
  signIn.finalize.mockResolvedValue(ok);
});

describe("ForgotPassword", () => {
  it("emails a code, then sets a new password and signs in, signing out other devices", async () => {
    render(
      <MemoryRouter>
        <ForgotPassword />
      </MemoryRouter>,
    );

    await userEvent.type(
      screen.getByRole("textbox", { name: "Email" }),
      "sam@example.com",
    );
    await userEvent.click(screen.getByRole("button", { name: "Send code" }));
    expect(signIn.create).toHaveBeenCalledWith({
      identifier: "sam@example.com",
    });
    expect(signIn.resetPasswordEmailCode.sendCode).toHaveBeenCalledOnce();

    await userEvent.type(
      await screen.findByRole("textbox", { name: "Code" }),
      "123456",
    );
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(signIn.resetPasswordEmailCode.verifyCode).toHaveBeenCalledWith({
      code: "123456",
    });

    await userEvent.type(
      await screen.findByLabelText("New password"),
      "new-secret-1",
    );
    await userEvent.type(
      screen.getByLabelText("Confirm new password"),
      "new-secret-1",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Set password and sign in" }),
    );

    expect(signIn.resetPasswordEmailCode.submitPassword).toHaveBeenCalledWith({
      password: "new-secret-1",
      signOutOfOtherSessions: true,
    });
    expect(signIn.finalize).toHaveBeenCalledOnce();
  });

  it("links back to sign in", () => {
    render(
      <MemoryRouter>
        <ForgotPassword />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("link", { name: "Back to sign in" }),
    ).toHaveAttribute("href", "/sign-in");
  });
});
