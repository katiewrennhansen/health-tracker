import type { Injury } from "@health-tracker/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { InjuryModal } from "@/components/InjuryModal";

// The form has its own tests; the stand-in shows what it was given and can "save".
vi.mock("@/features/LogEvents/InjuryForm", () => ({
  InjuryForm: ({
    injury,
    onSaved,
  }: {
    injury?: Injury;
    onSaved: () => void;
  }) => <button onClick={onSaved}>Save form for {injury?.id ?? "new"}</button>,
}));

const knee: Injury = {
  id: "i1",
  startDate: "2026-11-16",
  endDate: null,
  bodyArea: "knee",
  severity: 3,
  createdAt: "2026-11-16T09:00:00Z",
  updatedAt: "2026-11-16T09:00:00Z",
};

describe("InjuryModal", () => {
  it("opens an empty form to log an injury", () => {
    render(<InjuryModal onClose={vi.fn()} />);

    expect(
      screen.getByRole("heading", { name: "Log injury" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Save form for new")).toBeInTheDocument();
  });

  it("passes the injury to the form when editing", () => {
    render(<InjuryModal injury={knee} onClose={vi.fn()} />);

    expect(
      screen.getByRole("heading", { name: "Edit injury" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Save form for i1")).toBeInTheDocument();
  });

  it("closes once the form is saved", async () => {
    const onClose = vi.fn();
    render(<InjuryModal onClose={onClose} />);

    await userEvent.click(screen.getByText("Save form for new"));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
