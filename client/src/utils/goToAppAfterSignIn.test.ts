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
  await goToAppAfterSignIn(navigate)({
    session: session as SessionResource,
    decorateUrl: () => decorated,
  });
  return navigate;
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("goToAppAfterSignIn", () => {
  it("goes to Today", async () => {
    const navigate = await run({}, "/");

    expect(navigate).toHaveBeenCalledWith("/");
  });

  it("stays put, and says why, when the session has a task this app can't handle", async () => {
    const navigate = await run(
      { currentTask: { key: "choose-organization" } },
      "/",
    );

    expect(navigate).not.toHaveBeenCalled();
    expect(toast.danger).toHaveBeenCalledOnce();
  });
});
