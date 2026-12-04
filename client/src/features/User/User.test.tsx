import type { User as UserProfile } from "@health-tracker/shared";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { User } from "@/features/User/User";

// The page's data comes from useUser; each test sets what it returns.
const { useUserMock } = vi.hoisted(() => ({ useUserMock: vi.fn() }));
vi.mock("@/queries/useUser", () => ({ useUser: useUserMock }));
// The form inside the page needs its save hook, which these tests don't use.
vi.mock("@/queries/useUserMutations", () => ({
  useUserMutations: () => ({ saveUser: { mutateAsync: vi.fn() } }),
}));
// Clerk's user, where the name lives.
vi.mock("@clerk/react", () => ({
  useUser: () => ({ user: { firstName: "Clerk", lastName: "Name" } }),
}));
// The email, password and delete sections have their own tests; stand-ins show they're on the page.
vi.mock("@/features/User/EmailSection", () => ({
  EmailSection: () => <p>Email section</p>,
}));
vi.mock("@/features/User/PasswordSection", () => ({
  PasswordSection: () => <p>Password section</p>,
}));
vi.mock("@/features/User/DeleteAccountSection", () => ({
  DeleteAccountSection: () => <p>Delete account section</p>,
}));

const profile: UserProfile = {
  id: "user_123",
  age: 34,
  heightCm: 172.5,
  weightKg: 68.2,
  city: null,
  state: null,
  country: null,
  createdAt: "2026-11-01T10:00:00Z",
  updatedAt: "2026-11-01T10:00:00Z",
};

const loaded = (data: UserProfile | null) => ({
  data,
  isPending: false,
  error: null,
});

beforeEach(() => {
  useUserMock.mockReset();
});

describe("User (Account page)", () => {
  it("shows the page heading", () => {
    useUserMock.mockReturnValue(loaded(null));
    render(<User />);
    expect(
      screen.getByRole("heading", { name: "Account Details" }),
    ).toBeInTheDocument();
  });

  it("shows a spinner while the profile loads, and no form yet", () => {
    useUserMock.mockReturnValue({
      data: undefined,
      isPending: true,
      error: null,
    });
    render(<User />);

    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
    expect(
      screen.queryByRole("textbox", { name: "First name" }),
    ).not.toBeInTheDocument();
  });

  it("shows a message if the profile can't be loaded", () => {
    useUserMock.mockReturnValue({
      data: undefined,
      isPending: false,
      error: new Error("Server error"),
    });
    render(<User />);

    expect(
      screen.getByText("Unable to load your details."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("textbox", { name: "First name" }),
    ).not.toBeInTheDocument();
  });

  it("shows Clerk's name in the form, even before a profile is saved", () => {
    useUserMock.mockReturnValue(loaded(null));
    render(<User />);

    expect(screen.getByText("Your details")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "First name" })).toHaveValue(
      "Clerk",
    );
    expect(screen.getByRole("textbox", { name: "Last name" })).toHaveValue(
      "Name",
    );
  });

  it("shows the saved profile in the form", () => {
    useUserMock.mockReturnValue(loaded(profile));
    render(<User />);

    expect(screen.getByRole("textbox", { name: "First name" })).toHaveValue(
      "Clerk",
    );
    expect(screen.getByRole("textbox", { name: "Weight (kg)" })).toHaveValue(
      "68.2",
    );
  });

  it("has the email, password and delete-account sections, even while the profile loads", () => {
    useUserMock.mockReturnValue({
      data: undefined,
      isPending: true,
      error: null,
    });
    render(<User />);

    // Each section has a small title above it.
    for (const title of ["Email", "Password", "Delete account"]) {
      expect(screen.getByText(title)).toBeInTheDocument();
    }
    expect(screen.getByText("Email section")).toBeInTheDocument();
    expect(screen.getByText("Password section")).toBeInTheDocument();
    expect(screen.getByText("Delete account section")).toBeInTheDocument();
  });
});
