import { type Activity, activityListSchema } from "@health-tracker/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePaginatedList } from "@/queries/usePaginatedList";
import type { DateRange } from "@/utils/utils";

const api = vi.hoisted(() => vi.fn());
vi.mock("@/queries/useApi", () => ({ useApi: () => api }));
vi.mock("@clerk/react", () => ({ useAuth: () => ({ userId: "user_1" }) }));

/**
 * jsdom has no IntersectionObserver, so this stand-in records what's watched; `scrollIntoView()`
 * tells the current observers their element is now in view.
 */
let observers: { callback: IntersectionObserverCallback; watching: boolean }[] =
  [];
class FakeIntersectionObserver {
  private entry: { callback: IntersectionObserverCallback; watching: boolean };
  constructor(callback: IntersectionObserverCallback) {
    this.entry = { callback, watching: false };
    observers.push(this.entry);
  }
  observe() {
    this.entry.watching = true;
  }
  disconnect() {
    this.entry.watching = false;
  }
}
const scrollIntoView = () =>
  act(() => {
    for (const { callback } of observers.filter((o) => o.watching)) {
      callback(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
    }
  });

/** `count` activities, as the API would return a page of them. */
const activities = (count: number, from = 0): Activity[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `w${from + i}`,
    date: "2026-03-01",
    type: "run",
    durationMinutes: 30,
    effort: 5,
    createdAt: "2026-03-01T08:00:00Z",
  }));

/** The paths the hook has requested, e.g. "/activities?limit=20&offset=0". */
const requested = () => api.mock.calls.map(([path]) => path as string);

type ListProps = { range?: DateRange };

/** A list using the hook, with its end marker where a table would put it. */
function List({ range }: ListProps) {
  const {
    items: rows,
    error,
    loadMore: { watchEnd, hasNextPage, isFetchNextPageError, retry },
  } = usePaginatedList({
    queryKey: ["activities"],
    path: "/activities",
    schema: activityListSchema,
    range,
    pageSize: 2,
  });
  return (
    <div>
      <p>{rows.length} loaded</p>
      {error && <p>Load failed</p>}
      {hasNextPage && <div ref={watchEnd}>More</div>}
      {isFetchNextPageError && <button onClick={retry}>Try again</button>}
    </div>
  );
}

const renderList = (range?: ListProps["range"]) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <List range={range} />
    </QueryClientProvider>,
  );
};

beforeEach(() => {
  observers = [];
  vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
  api.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("usePaginatedList", () => {
  it("loads the first page, with the date range", async () => {
    api.mockResolvedValueOnce(activities(2));
    renderList({ startDate: "2026-03-01", endDate: null });

    expect(await screen.findByText("2 loaded")).toBeInTheDocument();
    expect(requested()).toEqual([
      "/activities?startDate=2026-03-01&limit=2&offset=0",
    ]);
  });

  it("loads the next page when the end of the list scrolls into view", async () => {
    api
      .mockResolvedValueOnce(activities(2))
      .mockResolvedValueOnce(activities(2, 2));
    renderList();
    await screen.findByText("2 loaded");

    scrollIntoView();

    expect(await screen.findByText("4 loaded")).toBeInTheDocument();
    expect(requested()).toEqual([
      "/activities?limit=2&offset=0",
      "/activities?limit=2&offset=2",
    ]);
  });

  it("stops after a short page, and doesn't load until scrolled", async () => {
    api
      .mockResolvedValueOnce(activities(2))
      .mockResolvedValueOnce(activities(1, 2));
    renderList();
    await screen.findByText("2 loaded");
    expect(requested()).toHaveLength(1);

    scrollIntoView();
    await screen.findByText("3 loaded");

    // Nothing more to load: the end marker is gone and nothing is watched.
    await waitFor(() => {
      expect(screen.queryByText("More")).not.toBeInTheDocument();
    });
    scrollIntoView();
    expect(requested()).toHaveLength(2);
  });

  it("reports an error when the first page can't be loaded", async () => {
    api.mockRejectedValueOnce(new Error("500"));
    renderList();

    expect(await screen.findByText("Load failed")).toBeInTheDocument();
  });

  it("keeps the loaded rows when the next page fails, stops loading, and retries on request", async () => {
    api
      .mockResolvedValueOnce(activities(2))
      .mockRejectedValueOnce(new Error("500"))
      .mockResolvedValueOnce(activities(1, 2));
    renderList();
    await screen.findByText("2 loaded");

    scrollIntoView();
    const tryAgain = await screen.findByRole("button", { name: "Try again" });

    // The rows stay, with no whole-list error.
    expect(screen.getByText("2 loaded")).toBeInTheDocument();
    expect(screen.queryByText("Load failed")).not.toBeInTheDocument();
    // Nothing is watched, so the failing page isn't requested again on its own.
    scrollIntoView();
    expect(requested()).toHaveLength(2);

    act(() => tryAgain.click());
    expect(await screen.findByText("3 loaded")).toBeInTheDocument();
  });
});
