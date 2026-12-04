import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { AuthNavbar } from "@/features/Authentication/AuthNavbar";

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthNavbar />
    </MemoryRouter>,
  );

describe("AuthNavbar", () => {
  it("shows the Kinevo logo and name", () => {
    renderAt("/sign-in");

    expect(screen.getByText("Kinevo")).toBeInTheDocument();
  });

  it("links the logo to the landing page", () => {
    renderAt("/sign-in");

    expect(screen.getByRole("link", { name: "Kinevo" })).toHaveAttribute(
      "href",
      "/",
    );
  });
});
