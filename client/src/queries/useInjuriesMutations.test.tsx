import { beforeEach, vi } from "vitest";
import { injuriesQueryKey } from "@/queries/useInjuries";
import { useInjuriesMutations } from "@/queries/useInjuriesMutations";
import { describeCrudMutations } from "@/test/queryHooks";

const api = vi.hoisted(() => vi.fn());
vi.mock("@/queries/useApi", () => ({ useApi: () => api }));

beforeEach(() => {
  api.mockReset();
});

describeCrudMutations(
  "useInjuriesMutations",
  useInjuriesMutations,
  { create: "createInjury", update: "updateInjury", delete: "deleteInjury" },
  "/injuries",
  injuriesQueryKey,
  { api },
);
