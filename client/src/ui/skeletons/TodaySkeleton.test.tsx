import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TodaySkeleton } from "./TodaySkeleton";

describe("TodaySkeleton", () => {
  it("announces loading once for the whole page", () => {
    render(<TodaySkeleton />);

    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
  });
});
