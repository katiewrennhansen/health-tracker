import type { ComponentProps } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ScaleField } from "@/components/ScaleField";

const renderScale = (props: Partial<ComponentProps<typeof ScaleField>> = {}) =>
  render(
    <ScaleField
      label="Effort"
      min={1}
      max={10}
      value={0}
      onChange={vi.fn()}
      lowLabel="Very easy"
      highLabel="All out"
      {...props}
    />,
  );

const picked = () =>
  screen
    .getAllByRole("radio")
    .filter((option) => option.getAttribute("aria-checked") === "true");

describe("ScaleField", () => {
  it("shows a button for every step from min to max, and the end labels", () => {
    renderScale({ min: 1, max: 5 });

    expect(screen.getAllByRole("radio").map((o) => o.textContent)).toEqual([
      "1",
      "2",
      "3",
      "4",
      "5",
    ]);
    expect(screen.getByText("Very easy")).toBeInTheDocument();
    expect(screen.getByText("All out")).toBeInTheDocument();
  });

  it("has nothing picked while the value is outside the range", () => {
    renderScale({ value: 0 });
    expect(picked()).toEqual([]);
  });

  it("marks the current value and shows its value text", () => {
    renderScale({ value: 7, valueText: "7 / 10 · Hard" });

    expect(picked().map((o) => o.textContent)).toEqual(["7"]);
    expect(screen.getByText("7 / 10 · Hard")).toBeInTheDocument();
  });

  it("calls onChange with the picked step as a number", async () => {
    const onChange = vi.fn();
    renderScale({ value: 3, onChange });

    await userEvent.click(screen.getByRole("radio", { name: "8" }));
    expect(onChange).toHaveBeenCalledWith(8);
  });

  it("shows the error message when there is one", () => {
    renderScale({ errorMessage: "Effort must be between 1 and 10" });
    expect(
      screen.getByText("Effort must be between 1 and 10"),
    ).toBeInTheDocument();
  });
});
