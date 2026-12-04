import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import { SsoCallback } from "@/features/Authentication/SsoCallback";

// Clerk's callback component is replaced; the test drives the callbacks it's given.
const callback = vi.hoisted(() => ({
  props: undefined as
    { navigateToSignIn: () => void; navigateToSignUp: () => void } | undefined,
}));
vi.mock("@clerk/react", () => ({
  HandleSSOCallback: (props: typeof callback.props) => {
    callback.props = props;
    return null;
  },
}));

const renderCallback = () =>
  render(
    <MemoryRouter initialEntries={["/sso-callback"]}>
      <Routes>
        <Route path="/sso-callback" element={<SsoCallback />} />
        <Route path="/sign-in" element={<p>Sign-in page</p>} />
        <Route path="/sign-up/continue" element={<p>Continue page</p>} />
      </Routes>
    </MemoryRouter>,
  );

describe("SsoCallback", () => {
  it("says it's signing in while Clerk finishes", () => {
    renderCallback();

    expect(screen.getByText("Signing you in…")).toBeInTheDocument();
  });

  it("goes to the continue page when a new account needs more details", () => {
    renderCallback();

    act(() => callback.props?.navigateToSignUp());

    expect(screen.getByText("Continue page")).toBeInTheDocument();
  });

  it("goes back to sign in when Google sign-in didn't work", () => {
    renderCallback();

    act(() => callback.props?.navigateToSignIn());

    expect(screen.getByText("Sign-in page")).toBeInTheDocument();
  });
});
