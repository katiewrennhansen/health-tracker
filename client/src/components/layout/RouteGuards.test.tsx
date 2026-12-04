import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  RequireSignedIn,
  RequireSignedOut,
} from "@/components/layout/RouteGuards";

const auth = vi.hoisted(() => ({ isLoaded: true, isSignedIn: false }));
vi.mock("@clerk/react", () => ({ useAuth: () => auth }));

/** Renders the app's guard layout at `path`, with a page to land on for each route. */
const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<RequireSignedIn />}>
          <Route path="/dashboard" element={<p>Today page</p>} />
        </Route>
        <Route element={<RequireSignedOut />}>
          <Route path="/" element={<p>Landing page</p>} />
          <Route path="/sign-up" element={<p>Sign-up page</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );

beforeEach(() => {
  auth.isLoaded = true;
  auth.isSignedIn = false;
});

describe("RequireSignedIn", () => {
  it("shows the page to a signed-in user", () => {
    auth.isSignedIn = true;
    renderAt("/dashboard");
    expect(screen.getByText("Today page")).toBeInTheDocument();
  });

  it("sends a signed-out user to the landing page", () => {
    renderAt("/dashboard");
    expect(screen.getByText("Landing page")).toBeInTheDocument();
    expect(screen.queryByText("Today page")).not.toBeInTheDocument();
  });

  it("shows nothing until Clerk has loaded", () => {
    auth.isLoaded = false;
    const { container } = renderAt("/dashboard");
    expect(container).toBeEmptyDOMElement();
  });
});

describe("RequireSignedOut", () => {
  it("shows sign up to a signed-out user", () => {
    renderAt("/sign-up");
    expect(screen.getByText("Sign-up page")).toBeInTheDocument();
  });

  it("sends a signed-in user from the landing page to Today", () => {
    auth.isSignedIn = true;
    renderAt("/");
    expect(screen.getByText("Today page")).toBeInTheDocument();
  });

  it("sends a signed-in user to Today", () => {
    auth.isSignedIn = true;
    renderAt("/sign-up");
    expect(screen.getByText("Today page")).toBeInTheDocument();
  });

  it("shows nothing until Clerk has loaded", () => {
    auth.isLoaded = false;
    const { container } = renderAt("/sign-up");
    expect(container).toBeEmptyDOMElement();
  });
});
