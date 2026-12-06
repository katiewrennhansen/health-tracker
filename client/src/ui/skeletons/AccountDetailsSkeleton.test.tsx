import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AccountDetailsSkeleton } from "./AccountDetailsSkeleton";

describe("AccountDetailsSkeleton", () => {
  it("announces loading once for the whole page", () => {
    render(<AccountDetailsSkeleton />);

    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
  });
});
