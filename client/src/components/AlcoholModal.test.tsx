import type { Alcohol } from "@health-tracker/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AlcoholModal } from "@/components/AlcoholModal";

// The form has its own tests; the stand-in shows what it was given and can "save".
vi.mock("@/features/LogEvents/AlcoholForm", () => ({
  AlcoholForm: ({
    entry,
    onSaved,
  }: {
    entry?: Alcohol;
    onSaved: () => void;
  }) => <button onClick={onSaved}>Save form for {entry?.id ?? "new"}</button>,
}));

const entry: Alcohol = {
  id: "d1",
  date: "2026-11-20",
  drinks: 2,
  createdAt: "2026-11-20T22:00:00Z",
  updatedAt: "2026-11-20T22:00:00Z",
};

describe("AlcoholModal", () => {
  it("opens an empty form to log drinks", () => {
    render(<AlcoholModal onClose={vi.fn()} />);

    expect(
      screen.getByRole("heading", { name: "Log alcohol" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Save form for new")).toBeInTheDocument();
  });

  it("passes the entry to the form when editing", () => {
    render(<AlcoholModal entry={entry} onClose={vi.fn()} />);

    expect(
      screen.getByRole("heading", { name: "Edit drinks" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Save form for d1")).toBeInTheDocument();
  });

  it("closes once the form is saved", async () => {
    const onClose = vi.fn();
    render(<AlcoholModal onClose={onClose} />);

    await userEvent.click(screen.getByText("Save form for new"));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
