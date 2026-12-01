import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RatingChip } from "@/ui/RatingChip";

/** The chip element around the rendered number. */
const chipFor = (value: number) =>
  screen.getByText(String(value)).closest(".chip");

describe("RatingChip", () => {
  it("shows the rating", () => {
    render(<RatingChip value={3} />);
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it.each([
    [5, "chip--success"],
    [4, "chip--success"],
    [3, "chip--warning"],
    [2, "chip--warning"],
    [1, "chip--danger"],
  ])("colours %i as %s when higher is better", (value, colourClass) => {
    render(<RatingChip value={value} />);
    expect(chipFor(value)).toHaveClass(colourClass);
  });

  it.each([
    [5, "chip--danger"],
    [4, "chip--danger"],
    [3, "chip--warning"],
    [2, "chip--warning"],
    [1, "chip--success"],
  ])(
    "colours %i as %s when reversed (higher is worse, e.g. soreness)",
    (value, colourClass) => {
      render(<RatingChip value={value} reverse />);
      expect(chipFor(value)).toHaveClass(colourClass);
    },
  );
});
