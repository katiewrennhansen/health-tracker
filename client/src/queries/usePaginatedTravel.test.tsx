import { travelListSchema } from "@health-tracker/shared";
import { beforeEach, vi } from "vitest";
import { travelQueryKey } from "@/queries/useTravel";
import { usePaginatedTravel } from "@/queries/usePaginatedTravel";
import { describePaginatedWrapper } from "@/test/queryHooks";

// The infinite-scroll logic is tested with usePaginatedList; a stand-in records what it's given.
const usePaginatedList = vi.hoisted(() => vi.fn());
vi.mock("@/queries/usePaginatedList", () => ({ usePaginatedList }));

beforeEach(() => {
  usePaginatedList.mockReset();
});

describePaginatedWrapper(
  "usePaginatedTravel",
  usePaginatedTravel,
  { path: "/travel", queryKey: travelQueryKey, schema: travelListSchema },
  usePaginatedList,
);
