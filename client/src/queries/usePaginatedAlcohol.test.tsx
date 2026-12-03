import { alcoholListSchema } from "@health-tracker/shared";
import { beforeEach, vi } from "vitest";
import { alcoholQueryKey } from "@/queries/useAlcohol";
import { usePaginatedAlcohol } from "@/queries/usePaginatedAlcohol";
import { describePaginatedWrapper } from "@/test/queryHooks";

// The infinite-scroll logic is tested with usePaginatedList; a stand-in records what it's given.
const usePaginatedList = vi.hoisted(() => vi.fn());
vi.mock("@/queries/usePaginatedList", () => ({ usePaginatedList }));

beforeEach(() => {
  usePaginatedList.mockReset();
});

describePaginatedWrapper(
  "usePaginatedAlcohol",
  usePaginatedAlcohol,
  { path: "/alcohol", queryKey: alcoholQueryKey, schema: alcoholListSchema },
  usePaginatedList,
);
