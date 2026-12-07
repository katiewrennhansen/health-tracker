import { render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RouteError } from "@/features/Errors/RouteError";

function Broken(): never {
  throw new Error("Secret internal detail");
}

/** A router whose page at `path` either crashes or is a missing route, caught by RouteError. */
const renderAt = (path: string) => {
  const router = createMemoryRouter(
    [
      {
        path: "/",
        errorElement: <RouteError />,
        children: [{ path: "broken", element: <Broken /> }],
      },
    ],
    { initialEntries: [path] },
  );
  render(<RouterProvider router={router} />);
};

beforeEach(() => {
  // The crash and React's own report of it are expected here.
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("RouteError", () => {
  it("shows a plain message and ways to recover when a page crashes, without the error's details", () => {
    renderAt("/broken");

    expect(
      screen.getByRole("heading", { name: "Something went wrong" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Reload page" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Secret internal detail/),
    ).not.toBeInTheDocument();
  });

  it("shows the not-found page for an address with no route", () => {
    renderAt("/nowhere");

    expect(
      screen.getByRole("heading", { name: "Page not found" }),
    ).toBeInTheDocument();
  });
});
