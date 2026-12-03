import { beforeEach, vi } from "vitest";
import { alcoholQueryKey } from "@/queries/useAlcohol";
import { useAlcoholMutations } from "@/queries/useAlcoholMutations";
import { describeCrudMutations } from "@/test/queryHooks";

const api = vi.hoisted(() => vi.fn());
vi.mock("@/queries/useApi", () => ({ useApi: () => api }));

beforeEach(() => {
  api.mockReset();
});

describeCrudMutations(
  "useAlcoholMutations",
  useAlcoholMutations,
  { create: "createAlcohol", update: "updateAlcohol", delete: "deleteAlcohol" },
  "/alcohol",
  alcoholQueryKey,
  { api },
);
