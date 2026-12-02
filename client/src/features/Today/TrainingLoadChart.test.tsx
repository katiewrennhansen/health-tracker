import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TrainingLoadChart } from "@/features/Today/TrainingLoadChart";
import { adviceFixture } from "@/test/fixtures";

describe("TrainingLoadChart", () => {
  it("shows the 7-day total with thousands separators", () => {
    render(<TrainingLoadChart trainingLoad={adviceFixture.trainingLoad} />);
    expect(screen.getByText("1,485")).toBeInTheDocument();
  });

  it("has one labelled bar per day, ending with today", () => {
    render(<TrainingLoadChart trainingLoad={adviceFixture.trainingLoad} />);

    const bars = screen.getAllByRole("listitem");
    expect(bars).toHaveLength(7);
    // Nov 16 2026 is a Monday; the labels say what screen readers hear.
    expect(bars[1]).toHaveAccessibleName("Mon: load 480");
    expect(bars[6]).toHaveAccessibleName("Today: load none logged");
  });

  it("shows a dash for today when nothing's logged yet, and 0 for an empty past day", () => {
    render(<TrainingLoadChart trainingLoad={adviceFixture.trainingLoad} />);

    expect(screen.getByText("—")).toBeInTheDocument();
    expect(screen.getByText("0")).toBeInTheDocument();
  });
});
