import { illnessListSchema } from "@health-tracker/shared";
import { beforeEach, vi } from "vitest";
import { illnessesQueryKey } from "@/queries/useIllnesses";
import { usePaginatedIllnesses } from "@/queries/usePaginatedIllnesses";
import { describePaginatedWrapper } from "@/test/queryHooks";

// The infinite-scroll logic is tested with usePaginatedList; a stand-in records what it's given.
const usePaginatedList = vi.hoisted(() => vi.fn());
vi.mock("@/queries/usePaginatedList", () => ({ usePaginatedList }));

beforeEach(() => {
  usePaginatedList.mockReset();
});

describePaginatedWrapper(
  "usePaginatedIllnesses",
  usePaginatedIllnesses,
  {
    path: "/illnesses",
    queryKey: illnessesQueryKey,
    schema: illnessListSchema,
  },
  usePaginatedList,
);
