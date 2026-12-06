import type { User } from "@health-tracker/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { UserForm } from "@/features/User/UserForm";
import type * as Ui from "@/ui";

// The profile save, Clerk's user (which saves the name) and the toasts are replaced with spies.
const { mutateAsync, clerkUser, toast, onClose } = vi.hoisted(() => ({
  mutateAsync: vi.fn(),
  onClose: vi.fn(),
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
  state: "Colorado",
  country: "USA",
  createdAt: "2026-11-01T10:00:00Z",
  updatedAt: "2026-11-01T10:00:00Z",
};
const name = { firstName: "Sam", lastName: "Lee" };

const field = (label: string) => screen.getByRole("textbox", { name: label });
const saveButton = () => screen.getByRole("button", { name: "Save details" });

beforeEach(() => {
  vi.clearAllMocks();
  clerkUser.update.mockResolvedValue(clerkUser);
  // By default the server saves what it's sent and returns it as the stored profile.
  mutateAsync.mockImplementation((values: Omit<User, "id">) =>
    Promise.resolve({ ...savedUser, ...values }),
  );
});

describe("UserForm", () => {
  it("shows the name from Clerk and the saved profile", () => {
    render(<UserForm user={savedUser} name={name} onClose={onClose} />);

    expect(field("First name")).toHaveValue("Sam");
    expect(field("Last name")).toHaveValue("Lee");
    expect(field("Age")).toHaveValue("34");
    expect(field("Height (cm)")).toHaveValue("172.5");
    expect(field("Weight (kg)")).toHaveValue("68.2");
    expect(field("City")).toHaveValue("Denver");
    expect(field("State")).toHaveValue("Colorado");
    expect(field("Country")).toHaveValue("USA");
  });

  it("has no email field: email changes go through their own verified section", () => {
    render(<UserForm user={savedUser} name={name} onClose={onClose} />);

    expect(
      screen.queryByRole("textbox", { name: "Email" }),
    ).not.toBeInTheDocument();
  });

  it("disables Save for a saved profile until something changes", () => {
    render(<UserForm user={savedUser} name={name} onClose={onClose} />);

    expect(saveButton()).toBeDisabled();
  });

  it("saves a new profile straight away, leaving Clerk's name alone when it's unchanged", async () => {
    render(<UserForm user={null} name={name} onClose={onClose} />);
    expect(saveButton()).toBeEnabled();

    await userEvent.type(field("Age"), "29");
    await userEvent.tab();
    await userEvent.click(saveButton());

    expect(mutateAsync).toHaveBeenCalledWith({
      age: 29,
      heightCm: null,
      weightKg: null,
      city: null,
      state: null,
      country: null,
    });
    expect(clerkUser.update).not.toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith("Account details saved.");
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("saves a changed name to Clerk", async () => {
    render(<UserForm user={savedUser} name={name} onClose={onClose} />);

    await userEvent.clear(field("First name"));
    await userEvent.type(field("First name"), "Samantha");
    await userEvent.click(saveButton());

    expect(clerkUser.update).toHaveBeenCalledWith({
      firstName: "Samantha",
      lastName: "Lee",
    });
    expect(toast.success).toHaveBeenCalledWith("Account details saved.");
  });

  it("saves a cleared optional field as null rather than 0", async () => {
    render(<UserForm user={savedUser} name={name} onClose={onClose} />);

    await userEvent.clear(field("Weight (kg)"));
    await userEvent.tab();
    await userEvent.click(saveButton());

    expect(mutateAsync).toHaveBeenCalledWith({
      age: 34,
      heightCm: 172.5,
      weightKg: null,
      city: "Denver",
      state: "Colorado",
      country: "USA",
    });
  });

  it("saves a typed location, and a cleared one as null", async () => {
    render(<UserForm user={savedUser} name={name} onClose={onClose} />);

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

  it("shows an error and saves nothing without a first name", async () => {
    render(<UserForm user={savedUser} name={name} onClose={onClose} />);

    await userEvent.clear(field("First name"));
    await userEvent.click(saveButton());

    expect(
      await screen.findByText("Enter your first name"),
    ).toBeInTheDocument();
    expect(clerkUser.update).not.toHaveBeenCalled();
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it("says when the name couldn't be saved to Clerk, and keeps what was typed", async () => {
    clerkUser.update.mockRejectedValue(new Error("network"));
    render(<UserForm user={savedUser} name={name} onClose={onClose} />);

    await userEvent.clear(field("First name"));
    await userEvent.type(field("First name"), "Samantha");
    await userEvent.click(saveButton());

    expect(toast.danger).toHaveBeenCalledWith("Couldn't save your name.");
    expect(toast.success).not.toHaveBeenCalled();
    expect(field("First name")).toHaveValue("Samantha");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("says when the profile couldn't be saved, and keeps what was typed", async () => {
    mutateAsync.mockRejectedValueOnce(new Error("Network error"));
    render(<UserForm user={savedUser} name={name} onClose={onClose} />);

    await userEvent.clear(field("City"));
    await userEvent.type(field("City"), "Boulder");
    await userEvent.click(saveButton());

    expect(toast.danger).toHaveBeenCalledWith(
      "Couldn't save your details. Please try again.",
    );
    expect(toast.success).not.toHaveBeenCalled();
    expect(field("City")).toHaveValue("Boulder");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("throws away the changes and closes on Cancel, saving nothing", async () => {
    render(<UserForm user={savedUser} name={name} onClose={onClose} />);

    await userEvent.clear(field("City"));
    await userEvent.type(field("City"), "Boulder");
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(field("City")).toHaveValue("Denver");
    expect(onClose).toHaveBeenCalledOnce();
    expect(mutateAsync).not.toHaveBeenCalled();
    expect(clerkUser.update).not.toHaveBeenCalled();
  });
});
