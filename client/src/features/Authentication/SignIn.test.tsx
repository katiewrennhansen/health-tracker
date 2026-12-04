import { ClerkAPIResponseError } from "@clerk/react/errors";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SignIn } from "@/features/Authentication/SignIn";
import type * as Ui from "@/ui";

// A stand-in for Clerk's sign-in: each method resolves like Clerk's (`{ error }`) and moves
// `status` along, as the real resource does.
const signIn = vi.hoisted(() => ({
  status: "needs_identifier",
  password: vi.fn(),
  finalize: vi.fn(),
  sso: vi.fn(),
  reset: vi.fn(),
  mfa: { sendEmailCode: vi.fn(), verifyEmailCode: vi.fn() },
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

const renderPage = () =>
  render(
    <MemoryRouter>
      <SignIn />
    </MemoryRouter>,
  );

const fillAndSubmit = async (
  email = "sam@example.com",
  password = "secret",
) => {
  await userEvent.type(screen.getByRole("textbox", { name: "Email" }), email);
  await userEvent.type(screen.getByLabelText("Password"), password);
  await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
};

beforeEach(() => {
  vi.clearAllMocks();
  signIn.status = "needs_identifier";
  signIn.password.mockImplementation(() => {
    signIn.status = "complete";
    return Promise.resolve(ok);
  });
  signIn.finalize.mockResolvedValue(ok);
  signIn.sso.mockResolvedValue(ok);
  signIn.reset.mockResolvedValue(ok);
  signIn.mfa.sendEmailCode.mockResolvedValue(ok);
  signIn.mfa.verifyEmailCode.mockImplementation(() => {
    signIn.status = "complete";
    return Promise.resolve(ok);
  });
});

describe("SignIn", () => {
  it("signs in with email and password, then finishes the session", async () => {
    renderPage();

    await fillAndSubmit();

    expect(signIn.password).toHaveBeenCalledWith({
      emailAddress: "sam@example.com",
      password: "secret",
    });
    expect(signIn.finalize).toHaveBeenCalledWith({
      navigate: expect.any(Function) as unknown,
    });
  });

  it("checks the form before asking Clerk", async () => {
    renderPage();

    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(
      await screen.findByText("Enter a valid email address"),
    ).toBeInTheDocument();
    expect(screen.getByText("Enter your password")).toBeInTheDocument();
    expect(signIn.password).not.toHaveBeenCalled();
  });

  it("shows Clerk's error under the field it's about", async () => {
    signIn.password.mockResolvedValue({
      error: new ClerkAPIResponseError("Unprocessable Entity", {
        data: [
          {
            code: "form_password_incorrect",
            message: "Password is incorrect.",
            long_message: "Password is incorrect. Try again.",
            meta: { param_name: "password" },
          },
        ],
        status: 422,
      }),
    });
    renderPage();

    await fillAndSubmit();

    expect(
      await screen.findByText("Password is incorrect. Try again."),
    ).toBeInTheDocument();
    expect(signIn.finalize).not.toHaveBeenCalled();
  });

  it("confirms a new device with an emailed code before finishing", async () => {
    signIn.password.mockImplementation(() => {
      signIn.status = "needs_client_trust";
      return Promise.resolve(ok);
    });
    renderPage();

    await fillAndSubmit();
    expect(signIn.mfa.sendEmailCode).toHaveBeenCalledOnce();
    expect(signIn.finalize).not.toHaveBeenCalled();

    await userEvent.type(
      await screen.findByRole("textbox", { name: "Code" }),
      "123456",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Confirm and sign in" }),
    );

    expect(signIn.mfa.verifyEmailCode).toHaveBeenCalledWith({ code: "123456" });
    expect(signIn.finalize).toHaveBeenCalledOnce();
  });

  it("can start over from the new-device step", async () => {
    signIn.password.mockImplementation(() => {
      signIn.status = "needs_client_trust";
      return Promise.resolve(ok);
    });
    renderPage();

    await fillAndSubmit();
    await userEvent.click(
      await screen.findByRole("button", { name: "Start over" }),
    );

    expect(signIn.reset).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "Sign in" })).toBeInTheDocument();
  });

  it("says two-factor sign-in isn't supported, rather than getting stuck", async () => {
    signIn.password.mockImplementation(() => {
      signIn.status = "needs_second_factor";
      return Promise.resolve(ok);
    });
    renderPage();

    await fillAndSubmit();

    expect(toast.danger).toHaveBeenCalledWith(
      "Two-factor sign-in isn't supported here yet.",
    );
    expect(signIn.finalize).not.toHaveBeenCalled();
  });

  it("continues with Google, coming back through the SSO callback", async () => {
    renderPage();

    await userEvent.click(
      screen.getByRole("button", { name: "Continue with Google" }),
    );

    expect(signIn.sso).toHaveBeenCalledWith({
      strategy: "oauth_google",
      redirectCallbackUrl: "/sso-callback",
      redirectUrl: "/dashboard",
    });
  });

  it("links to the password reset and to sign up", () => {
    renderPage();

    expect(
      screen.getByRole("link", { name: "Forgot password?" }),
    ).toHaveAttribute("href", "/sign-in/forgot-password");
    expect(
      screen.getByRole("link", { name: "Create an account" }),
    ).toHaveAttribute("href", "/sign-up");
  });
});
