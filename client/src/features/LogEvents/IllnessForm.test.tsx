import type { Illness } from "@health-tracker/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { IllnessForm } from "@/features/LogEvents/IllnessForm";
import type * as Ui from "@/ui";
import { today } from "@/utils/utils";

const { createIllness, updateIllness, toast } = vi.hoisted(() => ({
  createIllness: { mutateAsync: vi.fn(), isPending: false },
  updateIllness: { mutateAsync: vi.fn(), isPending: false },
  toast: { success: vi.fn(), danger: vi.fn() },
}));
vi.mock("@/queries/useIllnessesMutations", () => ({
  useIllnessesMutations: () => ({ createIllness, updateIllness }),
}));
vi.mock("@/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof Ui>()),
  toast,
}));

const savedIllness: Illness = {
  id: "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d",
  startDate: "2026-11-18",
  endDate: null,
  severity: "mild",
  symptoms: ["cough"],
  createdAt: "2026-11-18T09:00:00Z",
  updatedAt: "2026-11-18T09:00:00Z",
};

const pick = (name: string | RegExp) => screen.getByRole("radio", { name });
const button = (name: string) => screen.getByRole("button", { name });

/** Opens the symptoms dropdown and picks each symptom by its label. */
const chooseSymptoms = async (...labels: string[]) => {
  await userEvent.click(screen.getByRole("button", { name: /symptoms/i }));
  for (const label of labels) {
    await userEvent.click(await screen.findByRole("option", { name: label }));
  }
  await userEvent.keyboard("{Escape}");
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("IllnessForm", () => {
  it("logs a new illness with its severity and symptoms", async () => {
    render(<IllnessForm />);

    await userEvent.click(pick(/^Moderate/));
    await chooseSymptoms("Fever", "Cough");
    await userEvent.click(button("Save illness"));

    expect(createIllness.mutateAsync).toHaveBeenCalledWith({
      startDate: today(),
      endDate: null,
      severity: "moderate",
      symptoms: ["fever", "cough"],
    });
    expect(toast.success).toHaveBeenCalledWith("Illness saved.");
  });

  it("asks for at least one symptom before saving", async () => {
    render(<IllnessForm />);
    await userEvent.click(button("Save illness"));

    expect(
      await screen.findByText("Pick at least one symptom"),
    ).toBeInTheDocument();
    expect(createIllness.mutateAsync).not.toHaveBeenCalled();
  });

  it("always shows the rest rule for fever and chest symptoms", () => {
    render(<IllnessForm />);
    expect(
      screen.getByText(/Fever or chest symptoms .* set today's advice to rest/),
    ).toBeInTheDocument();
  });

  it("edits an illness, sending only what changed", async () => {
    const onSaved = vi.fn();
    render(<IllnessForm illness={savedIllness} onSaved={onSaved} />);

    await userEvent.click(pick(/^Severe/));
    await userEvent.click(button("Save changes"));

    expect(updateIllness.mutateAsync).toHaveBeenCalledWith({
      id: savedIllness.id,
      patch: { severity: "severe" },
    });
    expect(onSaved).toHaveBeenCalledOnce();
  });
});
