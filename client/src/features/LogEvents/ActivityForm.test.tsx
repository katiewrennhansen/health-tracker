import type { Activity } from "@health-tracker/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ActivityForm } from "@/features/LogEvents/ActivityForm";
import type * as Ui from "@/ui";
import { today } from "@/utils/utils";

const { createActivity, updateActivity, toast } = vi.hoisted(() => ({
  createActivity: { mutateAsync: vi.fn(), isPending: false },
  updateActivity: { mutateAsync: vi.fn(), isPending: false },
  toast: { success: vi.fn(), danger: vi.fn() },
}));
vi.mock("@/queries/useActivitiesMutations", () => ({
  useActivitiesMutation: () => ({ createActivity, updateActivity }),
}));
vi.mock("@/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof Ui>()),
  toast,
}));

const savedRun: Activity = {
  id: "6f1c2b9e-1d4a-4c8e-9b7a-2f3e4d5c6b7a",
  date: "2026-11-20",
  type: "run",
  durationMinutes: 45,
  effort: 7,
  createdAt: "2026-11-20T08:00:00Z",
};

const pick = (name: string | RegExp) => screen.getByRole("radio", { name });
const button = (name: string) => screen.getByRole("button", { name });
const save = () => userEvent.click(button("Save workout"));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("ActivityForm", () => {
  it("logs a new workout with the type, duration and effort picked", async () => {
    const onSaved = vi.fn();
    render(<ActivityForm onSaved={onSaved} />);

    await userEvent.click(pick("Swim"));
    await userEvent.click(pick("45"));
    await userEvent.click(pick("7"));
    await save();

    expect(createActivity.mutateAsync).toHaveBeenCalledWith({
      date: today(),
      type: "swim",
      durationMinutes: 45,
      effort: 7,
    });
    expect(toast.success).toHaveBeenCalledWith(
      "Workout saved. Today's advice will update.",
    );
    expect(onSaved).toHaveBeenCalledOnce();
  });

  it("previews the training load as duration and effort are picked", async () => {
    render(<ActivityForm />);

    await userEvent.click(pick("45"));
    await userEvent.click(pick("7"));

    expect(
      screen.getByText(/Adds 315 to this week's training load/),
    ).toBeInTheDocument();
    expect(screen.getByText("7 / 10 · Hard")).toBeInTheDocument();
  });

  it("asks for a duration and effort before saving", async () => {
    render(<ActivityForm />);
    await save();

    expect(
      await screen.findByText("Duration must be at least 1 minute"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Effort must be between 1 and 10"),
    ).toBeInTheDocument();
    expect(createActivity.mutateAsync).not.toHaveBeenCalled();
  });

  it("edits a workout, sending only the fields that changed", async () => {
    render(<ActivityForm activity={savedRun} />);

    await userEvent.click(pick("8"));
    await save();

    expect(updateActivity.mutateAsync).toHaveBeenCalledWith({
      id: savedRun.id,
      patch: { effort: 8 },
    });
    expect(createActivity.mutateAsync).not.toHaveBeenCalled();
  });

  it("just closes when an edit is saved without changes", async () => {
    const onSaved = vi.fn();
    render(<ActivityForm activity={savedRun} onSaved={onSaved} />);

    await save();

    expect(onSaved).toHaveBeenCalledOnce();
    expect(updateActivity.mutateAsync).not.toHaveBeenCalled();
  });

  it("tells the user when saving fails", async () => {
    createActivity.mutateAsync.mockRejectedValueOnce(new Error("500"));
    render(<ActivityForm />);

    await userEvent.click(pick("30"));
    await userEvent.click(pick("5"));
    await save();

    expect(toast.danger).toHaveBeenCalledWith(
      "Couldn't save the workout. Please try again.",
    );
  });
});
