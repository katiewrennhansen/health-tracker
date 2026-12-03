import { beforeEach, vi } from "vitest";
import { travelQueryKey } from "@/queries/useTravel";
import { useTravelMutations } from "@/queries/useTravelMutations";
import { describeCrudMutations } from "@/test/queryHooks";

const api = vi.hoisted(() => vi.fn());
vi.mock("@/queries/useApi", () => ({ useApi: () => api }));

beforeEach(() => {
  api.mockReset();
});

describeCrudMutations(
  "useTravelMutations",
  useTravelMutations,
  { create: "createTravel", update: "updateTravel", delete: "deleteTravel" },
  "/travel",
  travelQueryKey,
  { api },
);
