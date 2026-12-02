import type { Injury } from "@health-tracker/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { InjuryForm } from "@/features/LogEvents/InjuryForm";
import type * as Ui from "@/ui";
import { today } from "@/utils/utils";

const { createInjury, updateInjury, toast } = vi.hoisted(() => ({
  createInjury: { mutateAsync: vi.fn(), isPending: false },
  updateInjury: { mutateAsync: vi.fn(), isPending: false },
  toast: { success: vi.fn(), danger: vi.fn() },
}));
vi.mock("@/queries/useInjuriesMutations", () => ({
  useInjuriesMutations: () => ({ createInjury, updateInjury }),
}));
vi.mock("@/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof Ui>()),
  toast,
}));

const savedInjury: Injury = {
  id: "5d4c3b2a-1f0e-4d9c-8b7a-6f5e4d3c2b1a",
  startDate: "2026-11-16",
  endDate: null,
  bodyArea: "knee",
  severity: 3,
  createdAt: "2026-11-16T09:00:00Z",
  updatedAt: "2026-11-16T09:00:00Z",
};

const pick = (name: string | RegExp) => screen.getByRole("radio", { name });
const button = (name: string) => screen.getByRole("button", { name });

beforeEach(() => {
  vi.clearAllMocks();
});

describe("InjuryForm", () => {
  it("logs a new injury that started today and is still going", async () => {
    render(<InjuryForm />);

    await userEvent.click(pick("Ankle"));
    await userEvent.click(pick("5"));
    await userEvent.click(button("Save injury"));

    expect(createInjury.mutateAsync).toHaveBeenCalledWith({
      startDate: today(),
      endDate: null,
      bodyArea: "ankle",
      severity: 5,
    });
    expect(toast.success).toHaveBeenCalledWith("Injury saved.");
  });

  it("needs a body area before saving", async () => {
    render(<InjuryForm />);
    await userEvent.click(button("Save injury"));

    expect(createInjury.mutateAsync).not.toHaveBeenCalled();
  });

  it("edits an injury, sending only what changed", async () => {
    const onSaved = vi.fn();
    render(<InjuryForm injury={savedInjury} onSaved={onSaved} />);

    expect(pick("Knee")).toHaveAttribute("aria-checked", "true");
    await userEvent.click(pick("6"));
    await userEvent.click(button("Save changes"));

    expect(updateInjury.mutateAsync).toHaveBeenCalledWith({
      id: savedInjury.id,
      patch: { severity: 6 },
    });
    expect(toast.success).toHaveBeenCalledWith("Injury updated.");
    expect(onSaved).toHaveBeenCalledOnce();
  });

  it("tells the user when saving fails", async () => {
    createInjury.mutateAsync.mockRejectedValueOnce(new Error("500"));
    render(<InjuryForm />);

    await userEvent.click(pick("Back"));
    await userEvent.click(button("Save injury"));

    expect(toast.danger).toHaveBeenCalledWith(
      "Couldn't save the injury. Please try again.",
    );
  });
});
