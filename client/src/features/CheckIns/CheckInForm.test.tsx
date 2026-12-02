import type { CheckIn } from "@health-tracker/shared";
import type * as HeroUi from "@heroui/react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CheckInForm } from "@/features/CheckIns/CheckInForm";
import { today } from "@/utils/utils";

const { createCheckin, updateCheckIn, toast } = vi.hoisted(() => ({
  createCheckin: { mutateAsync: vi.fn(), isPending: false },
  updateCheckIn: { mutateAsync: vi.fn(), isPending: false },
  toast: { success: vi.fn(), danger: vi.fn() },
}));
vi.mock("@/queries/useCheckInsMutations", () => ({
  useCheckInsMutation: () => ({ createCheckin, updateCheckIn }),
}));
vi.mock("@heroui/react", async (importOriginal) => ({
  ...(await importOriginal<typeof HeroUi>()),
  toast,
}));

const savedCheckIn: CheckIn = {
  id: "3f1c2b4a-5d6e-4f70-8a9b-0c1d2e3f4a5b",
  date: "2026-11-20",
  sleepMinutes: 420,
  soreness: 2,
  mood: 4,
  energy: 4,
  stress: 1,
  createdAt: "2026-11-20T07:00:00Z",
  updatedAt: "2026-11-20T07:00:00Z",
};

const rate = (field: string, value: number) =>
  userEvent.click(
    within(screen.getByRole("radiogroup", { name: field })).getByRole("radio", {
      name: String(value),
    }),
  );
const sleepInput = () =>
  screen.getByRole("textbox", { name: "Hours slept last night" });

beforeEach(() => {
  vi.clearAllMocks();
});

describe("CheckInForm", () => {
  it("starts a new check-in at 8 hours and middle ratings", () => {
    render(<CheckInForm />);

    expect(sleepInput()).toHaveValue("8");
    for (const field of ["Muscle soreness", "Mood", "Energy", "Stress"]) {
      expect(
        within(screen.getByRole("radiogroup", { name: field })).getByRole(
          "radio",
          { name: "3" },
        ),
      ).toBeChecked();
    }
  });

  it("saves today's check-in with the chosen ratings and sleep in minutes", async () => {
    const onSaved = vi.fn();
    render(<CheckInForm onSaved={onSaved} />);

    await userEvent.clear(sleepInput());
    await userEvent.type(sleepInput(), "6.5");
    await userEvent.tab();
    await rate("Muscle soreness", 4);
    await rate("Mood", 2);
    await rate("Energy", 5);
    await rate("Stress", 1);
    await userEvent.click(
      screen.getByRole("button", { name: "Save check-in" }),
    );

    expect(createCheckin.mutateAsync).toHaveBeenCalledWith({
      date: today(),
      sleepMinutes: 390,
      soreness: 4,
      mood: 2,
      energy: 5,
      stress: 1,
    });
    expect(toast.success).toHaveBeenCalledWith("Check-in saved");
    expect(onSaved).toHaveBeenCalledOnce();
  });

  it("shows an error toast when saving fails", async () => {
    createCheckin.mutateAsync.mockRejectedValueOnce(new Error("Network"));
    const onSaved = vi.fn();
    render(<CheckInForm onSaved={onSaved} />);

    await userEvent.click(
      screen.getByRole("button", { name: "Save check-in" }),
    );

    expect(toast.danger).toHaveBeenCalledWith("Couldn't save the check-in");
    expect(toast.success).not.toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("fills in an existing check-in for editing", () => {
    render(<CheckInForm checkIn={savedCheckIn} />);

    expect(sleepInput()).toHaveValue("7");
    expect(
      within(screen.getByRole("radiogroup", { name: "Mood" })).getByRole(
        "radio",
        { name: "4" },
      ),
    ).toBeChecked();
    expect(
      screen.getByRole("button", { name: "Save changes" }),
    ).toBeInTheDocument();
  });

  it("edits a check-in, sending only what changed", async () => {
    const onSaved = vi.fn();
    render(<CheckInForm checkIn={savedCheckIn} onSaved={onSaved} />);

    await rate("Energy", 2);
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(updateCheckIn.mutateAsync).toHaveBeenCalledWith({
      id: savedCheckIn.id,
      patch: { energy: 2 },
    });
    expect(createCheckin.mutateAsync).not.toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith("Check-in updated");
    expect(onSaved).toHaveBeenCalledOnce();
  });

  it("sends nothing when an edit is saved unchanged", async () => {
    const onSaved = vi.fn();
    render(<CheckInForm checkIn={savedCheckIn} onSaved={onSaved} />);

    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(updateCheckIn.mutateAsync).not.toHaveBeenCalled();
    expect(onSaved).toHaveBeenCalledOnce();
  });
});
