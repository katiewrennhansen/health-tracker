import type { Illness } from "@health-tracker/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { IllnessModal } from "@/components/IllnessModal";

// The form has its own tests; the stand-in shows what it was given and can "save".
vi.mock("@/features/LogEvents/IllnessForm", () => ({
  IllnessForm: ({
    illness,
    onSaved,
  }: {
    illness?: Illness;
    onSaved: () => void;
  }) => <button onClick={onSaved}>Save form for {illness?.id ?? "new"}</button>,
}));

const flu: Illness = {
  id: "s1",
  startDate: "2026-11-18",
  endDate: null,
  severity: "mild",
  symptoms: ["cough"],
  createdAt: "2026-11-18T09:00:00Z",
  updatedAt: "2026-11-18T09:00:00Z",
};

describe("IllnessModal", () => {
  it("opens an empty form to log an illness", () => {
    render(<IllnessModal onClose={vi.fn()} />);

    expect(
      screen.getByRole("heading", { name: "Log illness" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Save form for new")).toBeInTheDocument();
  });

  it("passes the illness to the form when editing", () => {
    render(<IllnessModal illness={flu} onClose={vi.fn()} />);

    expect(
      screen.getByRole("heading", { name: "Edit illness" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Save form for s1")).toBeInTheDocument();
  });

  it("closes once the form is saved", async () => {
    const onClose = vi.fn();
    render(<IllnessModal onClose={onClose} />);

    await userEvent.click(screen.getByText("Save form for new"));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
