import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CheckInBanner } from "@/features/Today/CheckInBanner";

describe("CheckInBanner", () => {
  it("prompts for the morning check-in", () => {
    render(<CheckInBanner onStartCheckIn={vi.fn()} />);
    expect(screen.getByText("Morning check-in")).toBeInTheDocument();
  });

  it("calls onStartCheckIn from the Start check-in button", async () => {
    const onStartCheckIn = vi.fn();
    render(<CheckInBanner onStartCheckIn={onStartCheckIn} />);

    await userEvent.click(
      screen.getByRole("button", { name: /start check-in/i }),
    );
    expect(onStartCheckIn).toHaveBeenCalledOnce();
  });
});
