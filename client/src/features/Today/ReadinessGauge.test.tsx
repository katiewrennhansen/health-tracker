import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ReadinessGauge } from "@/features/Today/ReadinessGauge";

/** The arc segments that are coloured in (the rest are the neutral `stroke-default`). */
const filledSegments = (container: HTMLElement) =>
  [...container.querySelectorAll("path")].filter(
    (path) => !path.classList.contains("stroke-default"),
  );

describe("ReadinessGauge", () => {
  it.each([
    ["rest", "1 of 4"],
    ["easy", "2 of 4"],
    ["moderate", "3 of 4"],
    ["go", "4 of 4"],
  ] as const)("shows %s as %s", (readiness, position) => {
    render(<ReadinessGauge readiness={readiness} />);
    expect(screen.getByText(readiness)).toBeInTheDocument();
    expect(screen.getByText(position)).toBeInTheDocument();
  });

  it("fills the arc up to today's level", () => {
    const { container } = render(<ReadinessGauge readiness="moderate" />);
    expect(container.querySelectorAll("path")).toHaveLength(4);
    expect(filledSegments(container)).toHaveLength(3);
  });

  it("hides the decorative arc from screen readers", () => {
    const { container } = render(<ReadinessGauge readiness="go" />);
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden");
  });
});
