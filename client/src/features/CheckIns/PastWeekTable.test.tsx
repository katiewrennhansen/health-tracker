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
    render(
      <PastWeekTable
        checkIns={[checkInOn(20)]}
        onEdit={vi.fn()}
        averageSleep={null}
      />,
    );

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

  it("shows every check-in it's given, newest first", () => {
    // The page asks the server for just the past week, so the table doesn't trim the list.
    const checkIns = Array.from({ length: 5 }, (_, i) => checkInOn(20 - i));
    render(
      <PastWeekTable
        checkIns={checkIns}
        onEdit={vi.fn()}
        averageSleep={null}
      />,
    );

    expect(
      screen.getAllByRole("rowheader").map((cell) => cell.textContent),
    ).toEqual([
      "Nov 20 2026",
      "Nov 19 2026",
      "Nov 18 2026",
      "Nov 17 2026",
      "Nov 16 2026",
    ]);
  });

  it("shows the average sleep it's given, not one worked out from the rows", () => {
    render(
      <PastWeekTable
        checkIns={[checkInOn(20, 300), checkInOn(19, 300)]}
        onEdit={vi.fn()}
        averageSleep={498}
      />,
    );

    expect(screen.getByText("Sleep: 8.3 h (average)")).toBeInTheDocument();
  });

  it("says when there are no check-ins yet, without an average", () => {
    render(
      <PastWeekTable checkIns={[]} onEdit={vi.fn()} averageSleep={null} />,
    );

    expect(screen.getByText("No check-ins yet.")).toBeInTheDocument();
    expect(screen.queryByText(/\(average\)/)).not.toBeInTheDocument();
  });

  it("edits the check-in whose button is pressed", async () => {
    const onEdit = vi.fn();
    const checkIns = [checkInOn(20), checkInOn(19)];
    render(
      <PastWeekTable checkIns={checkIns} onEdit={onEdit} averageSleep={null} />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Edit check-in for Nov 19 2026" }),
    );

    expect(onEdit).toHaveBeenCalledWith(checkIns[1]);
  });
});
