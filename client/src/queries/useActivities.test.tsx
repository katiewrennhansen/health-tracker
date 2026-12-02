import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useActivities } from "@/queries/useActivities";

const api = vi.hoisted(() => vi.fn());
vi.mock("@/queries/useApi", () => ({ useApi: () => api }));
vi.mock("@clerk/react", () => ({ useAuth: () => ({ userId: "user_1" }) }));

/** Runs the hook with a fresh query cache, so each test makes its own request. */
const renderUseActivities = (dates?: Parameters<typeof useActivities>[0]) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(() => useActivities(dates), { wrapper });
};

/** The path of the last API call, e.g. "/activities?startDate=2026-03-01". */
const requestedPath = async () => {
  await waitFor(() => {
    expect(api).toHaveBeenCalled();
  });
  return api.mock.lastCall?.[0] as string;
};

beforeEach(() => {
  api.mockReset();
  api.mockResolvedValue([]);
});

describe("useActivities", () => {
  it("asks for every activity when no dates are given", async () => {
    renderUseActivities();

    expect(await requestedPath()).toBe("/activities?");
  });

  it("sends both dates as query params", async () => {
    renderUseActivities({ startDate: "2026-03-01", endDate: "2026-03-31" });

    expect(await requestedPath()).toBe(
      "/activities?startDate=2026-03-01&endDate=2026-03-31",
    );
  });

  it.each([
    [{ startDate: "2026-03-01", endDate: null }, "?startDate=2026-03-01"],
    [{ startDate: "", endDate: "2026-03-31" }, "?endDate=2026-03-31"],
  ])("leaves out empty dates (%o)", async (dates, query) => {
    renderUseActivities(dates);

    expect(await requestedPath()).toBe(`/activities${query}`);
  });
});
