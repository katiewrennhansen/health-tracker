import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Alert } from "@/ui/Alert";

describe("Alert", () => {
  it("shows the title and description", () => {
    render(<Alert title="Morning check-in" description="About 20 seconds." />);
    expect(screen.getByText("Morning check-in")).toBeInTheDocument();
    expect(screen.getByText("About 20 seconds.")).toBeInTheDocument();
  });

  it("renders without a description", () => {
    render(<Alert title="Saved" />);
    expect(screen.getByText("Saved")).toBeInTheDocument();
  });

  it("shows a custom icon in place of the default one", () => {
    const { container } = render(
      <Alert title="Check-in" icon={<svg data-testid="custom-icon" />} />,
    );
    expect(screen.getByTestId("custom-icon")).toBeInTheDocument();
    expect(
      container.querySelector('[data-slot="alert-default-icon"]'),
    ).not.toBeInTheDocument();
  });

  it("falls back to the status's default icon when no icon is given", () => {
    // Regression test: passing `false` instead of `undefined` used to hide the default icon.
    const { container } = render(<Alert status="success" title="Done" />);
    expect(
      container.querySelector('[data-slot="alert-default-icon"]'),
    ).toBeInTheDocument();
  });

  it("renders actions that can be pressed", async () => {
    const onStart = vi.fn();
    render(
      <Alert
        title="Morning check-in"
        actions={
          <button type="button" onClick={onStart}>
            Start check-in
          </button>
        }
      />,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Start check-in" }),
    );
    expect(onStart).toHaveBeenCalledOnce();
  });
});
