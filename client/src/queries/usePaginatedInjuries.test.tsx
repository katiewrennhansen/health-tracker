import { injuryListSchema } from "@health-tracker/shared";
import { beforeEach, vi } from "vitest";
import { injuriesQueryKey } from "@/queries/useInjuries";
import { usePaginatedInjuries } from "@/queries/usePaginatedInjuries";
import { describePaginatedWrapper } from "@/test/queryHooks";

// The infinite-scroll logic is tested with usePaginatedList; a stand-in records what it's given.
const usePaginatedList = vi.hoisted(() => vi.fn());
vi.mock("@/queries/usePaginatedList", () => ({ usePaginatedList }));

beforeEach(() => {
  usePaginatedList.mockReset();
});

describePaginatedWrapper(
  "usePaginatedInjuries",
  usePaginatedInjuries,
  { path: "/injuries", queryKey: injuriesQueryKey, schema: injuryListSchema },
  usePaginatedList,
);
