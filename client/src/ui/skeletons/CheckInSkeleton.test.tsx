import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CheckInSkeleton } from "./CheckInSkeleton";

describe("CheckInSkeleton", () => {
  it("announces loading once for the whole page", () => {
    render(<CheckInSkeleton />);

    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
  });
});
