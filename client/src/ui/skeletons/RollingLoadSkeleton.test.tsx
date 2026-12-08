import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RollingLoadSkeleton } from "./RollingLoadSkeleton";

describe("RollingLoadSkeleton", () => {
  it("announces that it's loading", () => {
    render(<RollingLoadSkeleton />);

    expect(screen.getByRole("status", { name: "Loading" })).toBeInTheDocument();
  });

  it("stays quiet inside a page skeleton that announces loading itself", () => {
    render(<RollingLoadSkeleton announce={false} />);

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
