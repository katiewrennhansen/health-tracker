import type { User } from "@health-tracker/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { UserForm } from "@/features/User/UserForm";
import type * as Ui from "@/ui";

// The save mutation and the toasts are replaced with spies, so no server or toast UI is needed.
const { mutateAsync, toast } = vi.hoisted(() => ({
  mutateAsync: vi.fn(),
  toast: { success: vi.fn(), danger: vi.fn() },
}));
vi.mock("@/queries/useUserMutations", () => ({
  useUserMutations: () => ({ saveUser: { mutateAsync } }),
}));
vi.mock("@/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof Ui>()),
  toast,
}));

const savedUser: User = {
  id: "user_123",
  firstName: "Sam",
  lastName: "Lee",
  email: "sam@example.com",
  age: 34,
  heightCm: 172.5,
  weightKg: 68.2,
  city: "Denver",
  state: "Colorado",
  country: "USA",
  createdAt: "2026-11-01T10:00:00Z",
  updatedAt: "2026-11-01T10:00:00Z",
};

const field = (name: string) => screen.getByRole("textbox", { name });
const saveButton = () => screen.getByRole("button", { name: "Save details" });

beforeEach(() => {
  vi.clearAllMocks();
  // By default the server saves what it's sent and returns it as the stored user.
  mutateAsync.mockImplementation(
    (values: Omit<User, "id" | "createdAt" | "updatedAt">) =>
      Promise.resolve({ ...savedUser, ...values }),
  );
});

describe("UserForm", () => {
  it("starts empty for someone without a profile, with Save disabled until something changes", () => {
    render(<UserForm user={null} />);

    expect(field("First name")).toHaveValue("");
    expect(field("Last name")).toHaveValue("");
    expect(field("Email")).toHaveValue("");
    expect(field("Age")).toHaveValue("");
    expect(field("Height (cm)")).toHaveValue("");
    expect(field("Weight (kg)")).toHaveValue("");
    expect(saveButton()).toBeDisabled();
  });

  it("starts with the saved profile filled in", () => {
    render(<UserForm user={savedUser} />);

    expect(field("First name")).toHaveValue("Sam");
    expect(field("Last name")).toHaveValue("Lee");
    expect(field("Email")).toHaveValue("sam@example.com");
    expect(field("Age")).toHaveValue("34");
    expect(field("Height (cm)")).toHaveValue("172.5");
    expect(field("Weight (kg)")).toHaveValue("68.2");
    expect(field("City")).toHaveValue("Denver");
    expect(field("State")).toHaveValue("Colorado");
    expect(field("Country")).toHaveValue("USA");
  });

  it("saves a new profile, sending untouched optional fields as null", async () => {
    render(<UserForm user={null} />);

    await userEvent.type(field("First name"), "Alex");
    await userEvent.type(field("Last name"), "Kim");
    await userEvent.type(field("Age"), "29");
    await userEvent.tab();
    await userEvent.click(saveButton());

    expect(mutateAsync).toHaveBeenCalledWith({
      firstName: "Alex",
      lastName: "Kim",
      email: null,
      age: 29,
      heightCm: null,
      weightKg: null,
      city: null,
      state: null,
      country: null,
    });
    expect(toast.success).toHaveBeenCalledWith("Account details saved.");
    // The saved values are the new baseline, so there's nothing left to save.
    expect(saveButton()).toBeDisabled();
  });

  it("saves a cleared optional field as null rather than 0", async () => {
    render(<UserForm user={savedUser} />);

    await userEvent.clear(field("Weight (kg)"));
    await userEvent.tab();
    await userEvent.click(saveButton());

    expect(mutateAsync).toHaveBeenCalledWith({
      firstName: "Sam",
      lastName: "Lee",
      email: "sam@example.com",
      age: 34,
      heightCm: 172.5,
      weightKg: null,
      city: "Denver",
      state: "Colorado",
      country: "USA",
    });
  });

  it("saves a typed location, and a cleared one as null", async () => {
    render(<UserForm user={savedUser} />);

    await userEvent.clear(field("City"));
    await userEvent.type(field("City"), "Boulder");
    await userEvent.clear(field("State"));
    await userEvent.click(saveButton());

    expect(mutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        city: "Boulder",
        state: null,
        country: "USA",
      }),
    );
  });

  it("shows an error and doesn't save without a first name", async () => {
    render(<UserForm user={savedUser} />);

    await userEvent.clear(field("First name"));
    await userEvent.click(saveButton());

    expect(await screen.findByText("Enter your name")).toBeInTheDocument();
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it("tells the user when saving fails and keeps what they typed", async () => {
    mutateAsync.mockRejectedValueOnce(new Error("Network error"));
    render(<UserForm user={savedUser} />);

    await userEvent.clear(field("First name"));
    await userEvent.type(field("First name"), "Samantha");
    await userEvent.click(saveButton());

    expect(toast.danger).toHaveBeenCalledWith(
      "Couldn't save your details. Please try again.",
    );
    expect(toast.success).not.toHaveBeenCalled();
    expect(field("First name")).toHaveValue("Samantha");
  });

  it("saves a cleared email as null, and rejects one that isn't valid", async () => {
    render(<UserForm user={savedUser} />);

    await userEvent.clear(field("Email"));
    await userEvent.type(field("Email"), "not-an-email");
    await userEvent.click(saveButton());
    expect(
      await screen.findByText("Enter a valid email address"),
    ).toBeInTheDocument();
    expect(mutateAsync).not.toHaveBeenCalled();

    await userEvent.clear(field("Email"));
    await userEvent.click(saveButton());
    expect(mutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({ email: null }),
    );
  });
});
