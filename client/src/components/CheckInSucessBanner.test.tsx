import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CheckInSuccessBanner } from "@/components/CheckInSucessBanner";

describe("CheckInSuccessBanner", () => {
  it("says today's check-in is done", () => {
    render(<CheckInSuccessBanner />);

    expect(
      screen.getByText("Check-in completed for today!"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Come back tomorrow to check in again."),
    ).toBeInTheDocument();
  });
});
