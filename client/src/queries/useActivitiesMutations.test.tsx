import { beforeEach, vi } from "vitest";
import { activitiesQueryKey } from "@/queries/useActivities";
import { useActivitiesMutation } from "@/queries/useActivitiesMutations";
import { describeCrudMutations } from "@/test/queryHooks";

const api = vi.hoisted(() => vi.fn());
vi.mock("@/queries/useApi", () => ({ useApi: () => api }));

beforeEach(() => {
  api.mockReset();
});

describeCrudMutations(
  "useActivitiesMutation",
  useActivitiesMutation,
  {
    create: "createActivity",
    update: "updateActivity",
    delete: "deleteActivity",
  },
  "/activities",
  activitiesQueryKey,
  { api },
);
