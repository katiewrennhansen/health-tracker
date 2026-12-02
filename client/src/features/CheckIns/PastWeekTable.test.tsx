import type { CheckIn } from "@health-tracker/shared";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PastWeekTable } from "@/features/CheckIns/PastWeekTable";

const checkInOn = (day: number, sleepMinutes = 420): CheckIn => ({
  id: `3f1c2b4a-5d6e-4f70-8a9b-0c1d2e3f4a${String(day).padStart(2, "0")}`,
  date: `2026-11-${String(day).padStart(2, "0")}`,
  sleepMinutes,
  soreness: 2,
  mood: 4,
  energy: 3,
  stress: 1,
  createdAt: `2026-11-${String(day).padStart(2, "0")}T07:00:00Z`,
  updatedAt: `2026-11-${String(day).padStart(2, "0")}T07:00:00Z`,
});

describe("PastWeekTable", () => {
  it("lists a check-in's date, sleep and ratings", () => {
    render(<PastWeekTable checkIns={[checkInOn(20)]} onEdit={vi.fn()} />);

    expect(
      screen.getByRole("rowheader", { name: "Nov 20 2026" }),
    ).toBeInTheDocument();
    const row = screen.getByRole("row", { name: /Nov 20 2026/ });
    expect(row).toHaveTextContent("7.0 h");
    const cells = screen.getAllByRole("gridcell");
    expect(cells[1]).toHaveTextContent(/^2$/);
    expect(cells[2]).toHaveTextContent(/^4$/);
    expect(cells[3]).toHaveTextContent(/^3$/);
    expect(cells[4]).toHaveTextContent(/^1$/);
  });

  it("shows only the latest seven check-ins", () => {
    // Newest first, as the API returns them.
    const checkIns = Array.from({ length: 9 }, (_, i) => checkInOn(20 - i));
    render(<PastWeekTable checkIns={checkIns} onEdit={vi.fn()} />);

    expect(screen.getAllByRole("rowheader")).toHaveLength(7);
    expect(screen.getByText("Nov 14 2026")).toBeInTheDocument();
    expect(screen.queryByText("Nov 13 2026")).not.toBeInTheDocument();
  });

  it("averages sleep over the check-ins shown", () => {
    render(
      <PastWeekTable
        checkIns={[360, 480, 420, 420, 420, 420, 420, 600, 600].map(
          (sleepMinutes, i) => checkInOn(20 - i, sleepMinutes),
        )}
        onEdit={vi.fn()}
      />,
    );

    expect(
      screen.getByText("Sleep: 7.0 h (7-day average)"),
    ).toBeInTheDocument();
  });

  it("says when there are no check-ins yet, without an average", () => {
    render(<PastWeekTable checkIns={[]} onEdit={vi.fn()} />);

    expect(screen.getByText("No check-ins yet.")).toBeInTheDocument();
    expect(screen.queryByText(/7-day average/)).not.toBeInTheDocument();
  });

  it("edits the check-in whose button is pressed", async () => {
    const onEdit = vi.fn();
    const checkIns = [checkInOn(20), checkInOn(19)];
    render(<PastWeekTable checkIns={checkIns} onEdit={onEdit} />);

    await userEvent.click(
      screen.getByRole("button", { name: "Edit check-in for Nov 19 2026" }),
    );

    expect(onEdit).toHaveBeenCalledWith(checkIns[1]);
  });
});
