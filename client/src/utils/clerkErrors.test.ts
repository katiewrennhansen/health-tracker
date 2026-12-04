import { ClerkAPIResponseError, ClerkRuntimeError } from "@clerk/react/errors";
import { describe, expect, it } from "vitest";
import { clerkErrorMessage } from "@/utils/clerkErrors";

describe("clerkErrorMessage", () => {
  it("uses Clerk's own explanation of an API error", () => {
    const error = new ClerkAPIResponseError("Unprocessable Entity", {
      data: [
        {
          code: "form_password_incorrect",
          message: "Password is incorrect.",
          long_message: "Password is incorrect. Try again.",
        },
      ],
      status: 422,
    });

    expect(clerkErrorMessage(error, "fallback")).toBe(
      "Password is incorrect. Try again.",
    );
  });

  it("returns null when the user closed Clerk's confirm-it's-you prompt", () => {
    const cancelled = new ClerkRuntimeError("User cancelled", {
      code: "reverification_cancelled",
    });

    expect(clerkErrorMessage(cancelled, "fallback")).toBeNull();
  });

  it("falls back for anything else", () => {
    expect(clerkErrorMessage(new Error("network"), "Try again.")).toBe(
      "Try again.",
    );
  });
});
