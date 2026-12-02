import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ReadinessCard } from "@/features/Today/ReadinessCard";
import { adviceFixture } from "@/test/fixtures";

describe("ReadinessCard", () => {
  it("shows the readiness, headline and summary", () => {
    render(<ReadinessCard assessment={adviceFixture} />);

    expect(screen.getByText("easy")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Keep it light today" }),
    ).toBeInTheDocument();
    expect(screen.getByText(adviceFixture.summary)).toBeInTheDocument();
  });

  it("says when the advice includes this morning's check-in", () => {
    render(<ReadinessCard assessment={adviceFixture} />);
    expect(
      screen.getByText("Includes this morning's check-in."),
    ).toBeInTheDocument();
  });

  it("prompts for the check-in when it hasn't been done", () => {
    render(
      <ReadinessCard
        assessment={{ ...adviceFixture, hasCheckedInToday: false }}
      />,
    );
    expect(
      screen.getByText(
        "Do this morning's check-in to include sleep, soreness and stress.",
      ),
    ).toBeInTheDocument();
  });

  it("always shows the not-medical-advice note", () => {
    render(<ReadinessCard assessment={adviceFixture} />);
    expect(screen.getByText(/not medical advice/i)).toBeInTheDocument();
  });
});
