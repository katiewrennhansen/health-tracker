import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SignUpContinue } from "@/features/Authentication/SignUpContinue";
import type * as Ui from "@/ui";

const signUp = vi.hoisted(() => ({
  status: "missing_requirements",
  update: vi.fn(),
  finalize: vi.fn(),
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
      <SignUpContinue />
    </MemoryRouter>,
  );

beforeEach(() => {
  vi.clearAllMocks();
  signUp.status = "missing_requirements";
  signUp.update.mockImplementation(() => {
    signUp.status = "complete";
    return Promise.resolve(ok);
  });
  signUp.finalize.mockResolvedValue(ok);
});

describe("SignUpContinue", () => {
  it("asks for the name Google didn't give, then finishes", async () => {
    renderPage();

    await userEvent.type(
      screen.getByRole("textbox", { name: "First name" }),
      "Sam",
    );
    await userEvent.type(
      screen.getByRole("textbox", { name: "Last name" }),
      "Lee",
    );
    await userEvent.click(screen.getByRole("button", { name: "Finish" }));

    expect(signUp.update).toHaveBeenCalledWith({
      firstName: "Sam",
      lastName: "Lee",
    });
    expect(signUp.finalize).toHaveBeenCalledOnce();
  });

  it("points back to sign up or sign in when no sign-up is in progress", () => {
    signUp.status = "complete";
    renderPage();

    expect(screen.getByText("Nothing to finish")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Create an account" }),
    ).toHaveAttribute("href", "/sign-up");
  });
});
