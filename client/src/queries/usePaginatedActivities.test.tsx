import { activityListSchema } from "@health-tracker/shared";
import { beforeEach, vi } from "vitest";
import { activitiesQueryKey } from "@/queries/useActivities";
import { usePaginatedActivities } from "@/queries/usePaginatedActivities";
import { describePaginatedWrapper } from "@/test/queryHooks";

// The infinite-scroll logic is tested with usePaginatedList; a stand-in records what it's given.
const usePaginatedList = vi.hoisted(() => vi.fn());
vi.mock("@/queries/usePaginatedList", () => ({ usePaginatedList }));

beforeEach(() => {
  usePaginatedList.mockReset();
});

describePaginatedWrapper(
  "usePaginatedActivities",
  usePaginatedActivities,
  {
    path: "/activities",
    queryKey: activitiesQueryKey,
    schema: activityListSchema,
  },
  usePaginatedList,
);
