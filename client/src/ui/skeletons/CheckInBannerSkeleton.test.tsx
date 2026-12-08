import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CheckInBannerSkeleton } from "./CheckInBannerSkeleton";

describe("CheckInBannerSkeleton", () => {
  it("announces that it's loading", () => {
    render(<CheckInBannerSkeleton />);

    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
  });

  it("stays quiet while the page's own skeleton is announcing", () => {
    render(<CheckInBannerSkeleton announce={false} />);

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
