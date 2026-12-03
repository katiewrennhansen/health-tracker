import { beforeEach, vi } from "vitest";
import { checkInsQueryKey } from "@/queries/useCheckIns";
import { useCheckInsMutation } from "@/queries/useCheckInsMutations";
import { describeCrudMutations } from "@/test/queryHooks";

const api = vi.hoisted(() => vi.fn());
vi.mock("@/queries/useApi", () => ({ useApi: () => api }));

beforeEach(() => {
  api.mockReset();
});

// Check-ins can't be deleted, so there's no delete mutation to test.

describeCrudMutations(
  "useCheckInsMutation",
  useCheckInsMutation,
  { create: "createCheckin", update: "updateCheckIn" },
  "/check-ins",
  checkInsQueryKey,
  { api },
);
