import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it } from "vitest";
import { Landing } from "@/features/Landing/Landing";

/** The landing page, with stand-in sign-in and sign-up pages to navigate to. */
const renderLanding = () =>
  render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/sign-in" element={<p>Sign-in page</p>} />
        <Route path="/sign-up" element={<p>Sign-up page</p>} />
      </Routes>
    </MemoryRouter>,
  );

const navBar = () => screen.getByRole("navigation", { name: "Main" });

describe("Landing", () => {
  it("opens sign in from the navigation bar", async () => {
    renderLanding();

    await userEvent.click(
      within(navBar()).getByRole("button", { name: "Sign in" }),
    );

    expect(screen.getByText("Sign-in page")).toBeInTheDocument();
  });

  it("opens sign up from the navigation bar", async () => {
    renderLanding();

    await userEvent.click(
      within(navBar()).getByRole("button", { name: "Sign up" }),
    );

    expect(screen.getByText("Sign-up page")).toBeInTheDocument();
  });

  it("explains the app, and opens sign up from Get started", async () => {
    renderLanding();
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Know how hard to train today, and why.",
      }),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Get started" }));

    expect(screen.getByText("Sign-up page")).toBeInTheDocument();
  });

  it("opens sign in from I have an account", async () => {
    renderLanding();

    await userEvent.click(
      screen.getByRole("button", { name: "I have an account" }),
    );

    expect(screen.getByText("Sign-in page")).toBeInTheDocument();
  });

  it("shows the features and a sample of today's advice", () => {
    renderLanding();

    expect(
      screen.getByRole("heading", { name: "How it works" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Advice that explains itself" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Keep it light today")).toBeInTheDocument();
  });

  it("shows the not-medical-advice note", () => {
    renderLanding();
    expect(screen.getByText(/not medical advice/i)).toBeInTheDocument();
  });
});
