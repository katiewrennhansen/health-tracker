import { checkInListSchema } from "@health-tracker/shared";
import { beforeEach, vi } from "vitest";
import { checkInsQueryKey } from "@/queries/useCheckIns";
import { usePaginatedCheckIns } from "@/queries/usePaginatedCheckIns";
import { describePaginatedWrapper } from "@/test/queryHooks";

// The infinite-scroll logic is tested with usePaginatedList; a stand-in records what it's given.
const usePaginatedList = vi.hoisted(() => vi.fn());
vi.mock("@/queries/usePaginatedList", () => ({ usePaginatedList }));

beforeEach(() => {
  usePaginatedList.mockReset();
});

describePaginatedWrapper(
  "usePaginatedCheckIns",
  usePaginatedCheckIns,
  { path: "/check-ins", queryKey: checkInsQueryKey, schema: checkInListSchema },
  usePaginatedList,
);
