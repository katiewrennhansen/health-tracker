import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SignUp } from "@/features/Authentication/SignUp";
import type * as Ui from "@/ui";

// A stand-in for Clerk's sign-up: each method resolves like Clerk's (`{ error }`) and moves
// `status` along, as the real resource does.
const signUp = vi.hoisted(() => ({
  status: "missing_requirements",
  password: vi.fn(),
  finalize: vi.fn(),
  sso: vi.fn(),
  verifications: { sendEmailCode: vi.fn(), verifyEmailCode: vi.fn() },
}));
vi.mock("@clerk/react", () => ({
  useSignUp: () => ({ signUp, fetchStatus: "idle", errors: {} }),
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), danger: vi.fn() }));
vi.mock("@/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof Ui>()),
  toast,
}));

const ok = { error: null };

const renderPage = () =>
  render(
    <MemoryRouter>
      <SignUp />
    </MemoryRouter>,
  );

const fillDetails = async () => {
  await userEvent.type(
    screen.getByRole("textbox", { name: "First name" }),
    "Sam",
  );
  await userEvent.type(
    screen.getByRole("textbox", { name: "Last name" }),
    "Lee",
  );
  await userEvent.type(
    screen.getByRole("textbox", { name: "Email" }),
    "sam@example.com",
  );
  await userEvent.type(screen.getByLabelText("Password"), "long-secret-1");
  await userEvent.click(screen.getByRole("button", { name: "Create account" }));
};

beforeEach(() => {
  vi.clearAllMocks();
  signUp.status = "missing_requirements";
  signUp.password.mockResolvedValue(ok);
  signUp.verifications.sendEmailCode.mockResolvedValue(ok);
  signUp.verifications.verifyEmailCode.mockImplementation(() => {
    signUp.status = "complete";
    return Promise.resolve(ok);
  });
  signUp.finalize.mockResolvedValue(ok);
  signUp.sso.mockResolvedValue(ok);
});

describe("SignUp", () => {
  it("creates the account, emails a code, and finishes once it's verified", async () => {
    renderPage();

    await fillDetails();
    expect(signUp.password).toHaveBeenCalledWith({
      emailAddress: "sam@example.com",
      password: "long-secret-1",
      firstName: "Sam",
      lastName: "Lee",
    });
    expect(signUp.verifications.sendEmailCode).toHaveBeenCalledOnce();

    await userEvent.type(
      await screen.findByRole("textbox", { name: "Code" }),
      "123456",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Verify and continue" }),
    );

    expect(signUp.verifications.verifyEmailCode).toHaveBeenCalledWith({
      code: "123456",
    });
    expect(signUp.finalize).toHaveBeenCalledOnce();
  });

  it("asks for a longer password before calling Clerk", async () => {
    renderPage();

    await userEvent.type(screen.getByLabelText("Password"), "short");
    await userEvent.click(
      screen.getByRole("button", { name: "Create account" }),
    );

    expect(
      await screen.findByText("Use at least 8 characters"),
    ).toBeInTheDocument();
    expect(signUp.password).not.toHaveBeenCalled();
  });

  it("doesn't finish when the code isn't accepted", async () => {
    signUp.verifications.verifyEmailCode.mockResolvedValue({
      error: new Error("Incorrect code"),
    });
    renderPage();

    await fillDetails();
    await userEvent.type(
      await screen.findByRole("textbox", { name: "Code" }),
      "000000",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Verify and continue" }),
    );

    expect(toast.danger).toHaveBeenCalledWith(
      "Couldn't check that code. Please try again.",
    );
    expect(signUp.finalize).not.toHaveBeenCalled();
  });

  it("has a place for Clerk's bot-protection CAPTCHA", () => {
    const { container } = renderPage();

    expect(container.querySelector("#clerk-captcha")).not.toBeNull();
  });

  it("continues with Google, coming back through the SSO callback", async () => {
    renderPage();

    await userEvent.click(
      screen.getByRole("button", { name: "Continue with Google" }),
    );

    expect(signUp.sso).toHaveBeenCalledWith({
      strategy: "oauth_google",
      redirectCallbackUrl: "/sso-callback",
      redirectUrl: "/dashboard",
    });
  });
});
