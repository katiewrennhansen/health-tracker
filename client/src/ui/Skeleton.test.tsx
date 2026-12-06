import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Skeleton } from "./Skeleton";

describe("Skeleton", () => {
  it("renders a placeholder block with the app's corners and the given size", () => {
    const { container } = render(<Skeleton className="h-4 w-32" />);
    const block = container.firstElementChild;

    expect(block).toHaveClass("rounded-sm", "h-4", "w-32");
    expect(block).toBeEmptyDOMElement();
  });
});
