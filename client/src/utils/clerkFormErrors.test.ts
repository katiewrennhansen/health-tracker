import { ClerkAPIResponseError } from "@clerk/react/errors";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { showClerkFormErrors } from "@/utils/clerkFormErrors";
import type * as Ui from "@/ui";

const toast = vi.hoisted(() => ({ danger: vi.fn() }));
vi.mock("@/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof Ui>()),
  toast,
}));

/** A Clerk API error as Clerk's SDK builds it from the API's response. */
const clerkError = (
  ...errors: { code: string; message: string; param_name?: string }[]
) =>
  new ClerkAPIResponseError("Unprocessable Entity", {
    data: errors.map(({ param_name, ...error }) => ({
      ...error,
      long_message: `${error.message} (long)`,
      meta: param_name ? { param_name } : undefined,
    })),
    status: 422,
  });

beforeEach(() => {
  vi.clearAllMocks();
});

describe("showClerkFormErrors", () => {
  it("puts an error about a field under that field, and others in a toast", () => {
    const setError = vi.fn();

    showClerkFormErrors(
      clerkError(
        {
          code: "form_password_incorrect",
          message: "Password is incorrect.",
          param_name: "password",
        },
        { code: "too_many_requests", message: "Too many requests." },
      ),
      setError,
      { password: "password" },
      "fallback",
    );

    expect(setError).toHaveBeenCalledWith("password", {
      message: "Password is incorrect. (long)",
    });
    expect(toast.danger).toHaveBeenCalledWith("Too many requests. (long)");
  });

  it("shows the fallback for a non-Clerk failure", () => {
    const setError = vi.fn();

    showClerkFormErrors(new Error("network"), setError, {}, "Try again.");

    expect(toast.danger).toHaveBeenCalledWith("Try again.");
    expect(setError).not.toHaveBeenCalled();
  });
});
