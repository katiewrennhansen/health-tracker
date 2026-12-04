import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DeleteAccountSection } from "@/features/User/DeleteAccountSection";
import type * as Ui from "@/ui";

const deleteAccount = vi.hoisted(() => ({
  mutateAsync: vi.fn(),
  isPending: false,
}));
vi.mock("@/queries/useDeleteAccount", () => ({
  useDeleteAccount: () => deleteAccount,
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), danger: vi.fn() }));
vi.mock("@/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof Ui>()),
  toast,
}));

/** Opens the confirm dialog and returns its Delete button. */
const openDialog = async () => {
  await userEvent.click(screen.getByRole("button", { name: "Delete account" }));
  const dialog = await screen.findByRole("dialog");
  return {
    dialog,
    confirmBox: screen.getByRole("textbox", { name: "Type DELETE to confirm" }),
  };
};

const confirmButton = () =>
  screen
    .getAllByRole("button", { name: "Delete account" })
    .find((button) => button.closest("[role=dialog]")) as HTMLElement;

beforeEach(() => {
  vi.clearAllMocks();
  deleteAccount.mutateAsync.mockResolvedValue(undefined);
});

describe("DeleteAccountSection", () => {
  it("only deletes after DELETE is typed in the confirm dialog", async () => {
    render(<DeleteAccountSection />);

    const { dialog, confirmBox } = await openDialog();
    expect(dialog).toHaveTextContent("This can't be undone.");
    expect(confirmButton()).toBeDisabled();

    await userEvent.type(confirmBox, "delete");
    expect(confirmButton()).toBeDisabled();

    await userEvent.clear(confirmBox);
    await userEvent.type(confirmBox, "DELETE");
    await userEvent.click(confirmButton());

    expect(deleteAccount.mutateAsync).toHaveBeenCalledOnce();
  });

  it("deletes nothing when the dialog is cancelled", async () => {
    render(<DeleteAccountSection />);

    await openDialog();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(deleteAccount.mutateAsync).not.toHaveBeenCalled();
  });

  it("tells the user when the deletion fails", async () => {
    deleteAccount.mutateAsync.mockRejectedValue(new Error("500"));
    render(<DeleteAccountSection />);

    const { confirmBox } = await openDialog();
    await userEvent.type(confirmBox, "DELETE");
    await userEvent.click(confirmButton());

    expect(toast.danger).toHaveBeenCalledWith(
      "Couldn't delete your account. Please try again.",
    );
  });
});
