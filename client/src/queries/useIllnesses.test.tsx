import { beforeEach, vi } from "vitest";
import { useIllnesses } from "@/queries/useIllnesses";
import { describeListQuery } from "@/test/queryHooks";

const { api, auth } = vi.hoisted(() => {
  // Signed in as user_1; tests set `userId` to null for signed out.
  const auth: { userId: string | null } = { userId: "user_1" };
  return { api: vi.fn(), auth };
});
vi.mock("@/queries/useApi", () => ({ useApi: () => api }));
vi.mock("@clerk/react", () => ({ useAuth: () => auth }));

beforeEach(() => {
  api.mockReset();
  auth.userId = "user_1";
});

describeListQuery("useIllnesses", useIllnesses, "/illnesses", { api, auth });
