import { beforeEach, vi } from "vitest";
import { illnessesQueryKey } from "@/queries/useIllnesses";
import { useIllnessesMutations } from "@/queries/useIllnessesMutations";
import { describeCrudMutations } from "@/test/queryHooks";

const api = vi.hoisted(() => vi.fn());
vi.mock("@/queries/useApi", () => ({ useApi: () => api }));

beforeEach(() => {
  api.mockReset();
});

describeCrudMutations(
  "useIllnessesMutations",
  useIllnessesMutations,
  { create: "createIllness", update: "updateIllness", delete: "deleteIllness" },
  "/illnesses",
  illnessesQueryKey,
  { api },
);
