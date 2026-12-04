import type { SessionResource } from "@clerk/react/types";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { goToAppAfterSignIn } from "@/utils/goToAppAfterSignIn";
import type * as Ui from "@/ui";

const toast = vi.hoisted(() => ({ danger: vi.fn() }));
vi.mock("@/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof Ui>()),
  toast,
}));

/** Runs the callback as Clerk's finalize() would, with a session and a URL decorator. */
const run = async (session: { currentTask?: unknown }, decorated: string) => {
  const navigate = vi.fn();
  const decorateUrl = vi.fn(() => decorated);
  await goToAppAfterSignIn(navigate)({
    session: session as SessionResource,
    decorateUrl,
  });
  return { navigate, decorateUrl };
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("goToAppAfterSignIn", () => {
  it("goes to the dashboard (Today)", async () => {
    const { navigate, decorateUrl } = await run({}, "/dashboard");

    expect(decorateUrl).toHaveBeenCalledWith("/dashboard");
    expect(navigate).toHaveBeenCalledWith("/dashboard");
  });

  it("stays put, and says why, when the session has a task this app can't handle", async () => {
    const { navigate } = await run(
      { currentTask: { key: "choose-organization" } },
      "/dashboard",
    );

    expect(navigate).not.toHaveBeenCalled();
    expect(toast.danger).toHaveBeenCalledOnce();
  });
});
