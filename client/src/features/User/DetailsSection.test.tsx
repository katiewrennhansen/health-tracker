import type { User } from "@health-tracker/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DetailsSection } from "@/features/User/DetailsSection";
import type * as Ui from "@/ui";

const { mutateAsync, clerkUser, toast } = vi.hoisted(() => ({
  mutateAsync: vi.fn(),
  clerkUser: { update: vi.fn() },
  toast: { success: vi.fn(), danger: vi.fn() },
}));
vi.mock("@/queries/useUserMutations", () => ({
  useUserMutations: () => ({ saveUser: { mutateAsync } }),
}));
vi.mock("@clerk/react", () => ({ useUser: () => ({ user: clerkUser }) }));
vi.mock("@/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof Ui>()),
  toast,
}));

const savedUser: User = {
  id: "user_123",
  age: 34,
  heightCm: 172.5,
  weightKg: 68.2,
  city: "Denver",
  state: null,
  country: "USA",
  createdAt: "2026-11-01T10:00:00Z",
  updatedAt: "2026-11-01T10:00:00Z",
};
const name = { firstName: "Sam", lastName: "Lee" };

const editButton = () =>
  screen.getByRole("button", { name: "Edit your details" });
const field = (label: string) => screen.getByRole("textbox", { name: label });

beforeEach(() => {
  vi.clearAllMocks();
  mutateAsync.mockResolvedValue(savedUser);
});

describe("DetailsSection", () => {
  it("shows the saved details, not the form, until Edit is pressed", () => {
    render(<DetailsSection user={savedUser} name={name} />);

    for (const value of ["Sam", "Lee", "34", "172.5 cm", "68.2 kg"]) {
      expect(screen.getByText(value)).toBeInTheDocument();
    }
    expect(screen.getByText("Denver")).toBeInTheDocument();
    expect(screen.getByText("USA")).toBeInTheDocument();
    expect(
      screen.queryByRole("textbox", { name: "First name" }),
    ).not.toBeInTheDocument();
  });

  it("says Not set for details that haven't been saved", () => {
    render(<DetailsSection user={null} name={name} />);

    // Age, height, weight, city, state and country.
    expect(screen.getAllByText("Not set")).toHaveLength(6);
  });

  it("opens the form with the saved values from Edit, hiding the Edit button", async () => {
    render(<DetailsSection user={savedUser} name={name} />);

    await userEvent.click(editButton());

    expect(field("First name")).toHaveValue("Sam");
    expect(field("City")).toHaveValue("Denver");
    expect(
      screen.queryByRole("button", { name: "Edit your details" }),
    ).not.toBeInTheDocument();
  });

  it("closes the form on Cancel and throws away what was typed", async () => {
    render(<DetailsSection user={savedUser} name={name} />);
    await userEvent.click(editButton());
    await userEvent.clear(field("City"));
    await userEvent.type(field("City"), "Boulder");

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.getByText("Denver")).toBeInTheDocument();
    expect(screen.queryByText("Boulder")).not.toBeInTheDocument();
    await userEvent.click(editButton());
    expect(field("City")).toHaveValue("Denver");
  });

  it("closes the form once the details are saved", async () => {
    render(<DetailsSection user={savedUser} name={name} />);
    await userEvent.click(editButton());
    await userEvent.clear(field("City"));
    await userEvent.type(field("City"), "Boulder");

    await userEvent.click(screen.getByRole("button", { name: "Save details" }));

    expect(toast.success).toHaveBeenCalledWith("Account details saved.");
    expect(
      screen.queryByRole("textbox", { name: "City" }),
    ).not.toBeInTheDocument();
    expect(editButton()).toBeInTheDocument();
  });
});
