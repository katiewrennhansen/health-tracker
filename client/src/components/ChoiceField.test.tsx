import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { type Choice, ChoiceField } from "@/components/ChoiceField";

type Sport = "run" | "ride" | "swim";
const sports: Choice<Sport>[] = [
  { value: "run", label: "Run" },
  { value: "ride", label: "Ride" },
  { value: "swim", label: "Swim" },
];

describe("ChoiceField", () => {
  it("shows the label and one option per choice, with none picked yet", () => {
    render(
      <ChoiceField
        label="Type"
        options={sports}
        value={undefined}
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByRole("radiogroup", { name: "Type" })).toBeVisible();
    for (const name of ["Run", "Ride", "Swim"]) {
      expect(screen.getByRole("radio", { name })).toHaveAttribute(
        "aria-checked",
        "false",
      );
    }
  });

  it("marks the current value as picked", () => {
    render(
      <ChoiceField
        label="Type"
        options={sports}
        value="ride"
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByRole("radio", { name: "Ride" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  it("calls onChange with the picked option's value", async () => {
    const onChange = vi.fn();
    render(
      <ChoiceField
        label="Type"
        options={sports}
        value="run"
        onChange={onChange}
      />,
    );

    await userEvent.click(screen.getByRole("radio", { name: "Swim" }));
    expect(onChange).toHaveBeenCalledWith("swim");
  });

  it("shows an option's description under its label", () => {
    render(
      <ChoiceField
        label="Severity"
        options={[{ value: "mild", label: "Mild", description: "Can train" }]}
        value={undefined}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByRole("radio", { name: /Mild/ })).toHaveTextContent(
      "MildCan train",
    );
  });

  it("shows the error message only when there is one", () => {
    const { rerender } = render(
      <ChoiceField
        label="Type"
        options={sports}
        value={undefined}
        onChange={vi.fn()}
      />,
    );
    expect(screen.queryByText("Pick a type")).not.toBeInTheDocument();

    rerender(
      <ChoiceField
        label="Type"
        options={sports}
        value={undefined}
        onChange={vi.fn()}
        errorMessage="Pick a type"
      />,
    );
    expect(screen.getByText("Pick a type")).toBeInTheDocument();
  });
});
