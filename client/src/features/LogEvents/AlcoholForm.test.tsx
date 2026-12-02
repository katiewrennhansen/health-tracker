import type { Alcohol } from "@health-tracker/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { format, subDays } from "date-fns";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AlcoholForm } from "@/features/LogEvents/AlcoholForm";
import type * as Ui from "@/ui";
import { today } from "@/utils/utils";

const { createAlcohol, updateAlcohol, toast } = vi.hoisted(() => ({
  createAlcohol: { mutateAsync: vi.fn(), isPending: false },
  updateAlcohol: { mutateAsync: vi.fn(), isPending: false },
  toast: { success: vi.fn(), danger: vi.fn() },
}));
vi.mock("@/queries/useAlcoholMutations", () => ({
  useAlcoholMutations: () => ({ createAlcohol, updateAlcohol }),
}));
vi.mock("@/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof Ui>()),
  toast,
}));

const savedEntry: Alcohol = {
  id: "0b6f7c2e-3a1d-4e5f-8a9b-1c2d3e4f5a6b",
  date: "2026-11-20",
  drinks: 2,
  createdAt: "2026-11-20T22:00:00Z",
  updatedAt: "2026-11-20T22:00:00Z",
};

const pick = (name: string | RegExp) => screen.getByRole("radio", { name });
const button = (name: string) => screen.getByRole("button", { name });
const save = () => userEvent.click(button("Save drinks"));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("AlcoholForm", () => {
  it("logs today's drinks", async () => {
    render(<AlcoholForm />);

    await userEvent.click(pick("3"));
    await save();

    expect(createAlcohol.mutateAsync).toHaveBeenCalledWith({
      date: today(),
      drinks: 3,
    });
    expect(toast.success).toHaveBeenCalledWith(
      "Drinks saved. Today's advice will update.",
    );
  });

  it("logs drinks for last night", async () => {
    render(<AlcoholForm />);

    await userEvent.click(pick("Last night"));
    await userEvent.click(pick("2"));
    await save();

    expect(createAlcohol.mutateAsync).toHaveBeenCalledWith({
      date: format(subDays(new Date(), 1), "yyyy-MM-dd"),
      drinks: 2,
    });
  });

  it("asks for the exact number after picking 6+", async () => {
    render(<AlcoholForm />);

    expect(
      screen.queryByRole("textbox", { name: "Exact number of drinks" }),
    ).not.toBeInTheDocument();
    await userEvent.click(pick("6+"));

    expect(
      screen.getByRole("textbox", { name: "Exact number of drinks" }),
    ).toHaveValue("6");
  });

  it("asks how many drinks before saving", async () => {
    render(<AlcoholForm />);
    await save();

    expect(
      await screen.findByText("Enter at least 1 drink"),
    ).toBeInTheDocument();
    expect(createAlcohol.mutateAsync).not.toHaveBeenCalled();
  });

  it("edits an entry, sending only what changed", async () => {
    const onSaved = vi.fn();
    render(<AlcoholForm entry={savedEntry} onSaved={onSaved} />);

    await userEvent.click(pick("4"));
    await save();

    expect(updateAlcohol.mutateAsync).toHaveBeenCalledWith({
      id: savedEntry.id,
      patch: { drinks: 4 },
    });
    expect(toast.success).toHaveBeenCalledWith("Drinks updated.");
    expect(onSaved).toHaveBeenCalledOnce();
  });
});
