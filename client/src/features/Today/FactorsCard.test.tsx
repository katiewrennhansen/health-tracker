import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FactorsCard } from "@/features/Today/FactorsCard";
import { adviceFixture } from "@/test/fixtures";

/** The list item for a factor, found by its label. */
const factorRow = (label: string) =>
  screen.getByText(label).closest("li") ?? document.body;

describe("FactorsCard", () => {
  it("lists every factor with its comparison to the usual", () => {
    render(<FactorsCard factors={adviceFixture.factors} />);

    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByText("6.1 h · usual 7.2 h")).toBeInTheDocument();
    expect(
      screen.getByText("1,485 this week · usual 1,060"),
    ).toBeInTheDocument();
  });

  it("labels each factor by how it affects today", () => {
    render(<FactorsCard factors={adviceFixture.factors} />);

    expect(within(factorRow("Training load")).getByText("Clear")).toBeVisible();
    expect(within(factorRow("Sleep")).getByText("Limits")).toBeVisible();
    expect(within(factorRow("Illness")).getByText("Rest")).toBeVisible();
  });
});
