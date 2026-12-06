import { useAuth } from "@clerk/react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useCallback } from "react";
import { useApi } from "@/queries/useApi";
import type { TableLoadMore } from "@/ui";
import { type DateRange, dateRangeQuery } from "@/utils/utils";

/** How many entries each page of an infinitely scrolling list loads. */
export const listPageSize = 10;

type PaginatedListOptions<T> = {
  /** The list's query key (e.g. `activitiesQueryKey`), so saving or deleting reloads the pages. */
  queryKey: readonly unknown[];
  /** The list endpoint under /api, e.g. "/activities". */
  path: string;
  /** Parses one page, e.g. the shared `activityListSchema`. */
  schema: { parse: (data: unknown) => T[] };
  /** Only entries from `startDate` to `endDate` (`YYYY-MM-DD`, inclusive); empty means no limit. */
  range?: DateRange;
  pageSize?: number;
};

/**
 * One of the user's lists (activities, alcohol, ...), newest first, loaded a page at a time for an
 * infinitely scrolling table. The list endpoints take `limit` and `offset`.
 *
 * Pass `loadMore` to the `Table` (`<Table loadMore={loadMore}>`): when the end of the rows scrolls
 * into view (or is still in view after a page loads), the next page loads, until a page comes back
 * short.
 */
export const usePaginatedList = <T>({
  queryKey,
  path,
  schema,
  range = {},
  pageSize = listPageSize,
}: PaginatedListOptions<T>) => {
  const { userId } = useAuth();
  const api = useApi();
  const dates = dateRangeQuery(range);

  const query = useInfiniteQuery({
    // Under the list's own key, so its mutations' invalidation reloads the loaded pages too.
    queryKey: [...queryKey, userId, "pages", dates, pageSize],
    enabled: !!userId,
    initialPageParam: 0,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams(dates);
      params.set("limit", String(pageSize));
      params.set("offset", String(pageParam));
      return api(`${path}?${params.toString()}`, { schema });
    },
    // A full page might have more after it; a short one is the end. The next page starts after
    // everything loaded so far.
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length < pageSize ? undefined : allPages.length * pageSize,
  });

  const {
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
  } = query;

  // A callback ref, so it starts watching when the element mounts and stops when it unmounts. It's
  // rebuilt after each page loads, which checks again whether the end is still in view.
  const watchEnd = useCallback(
    (element: HTMLElement | null) => {
      // Not after a failed page either: "Try again" retries it, so a failing request doesn't loop.
      if (
        !element ||
        !hasNextPage ||
        isFetchingNextPage ||
        isFetchNextPageError
      ) {
        return;
      }
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry?.isIntersecting) void fetchNextPage();
        },
        // Start loading a little before the end comes into view.
        { rootMargin: "200px" },
      );
      observer.observe(element);
      return () => observer.disconnect();
    },
    [hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage],
  );

  const loadMore: TableLoadMore = {
    watchEnd,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    retry: () => void fetchNextPage(),
  };

  return {
    items: query.data?.pages.flat() ?? [],
    isPending: query.isPending,
    // Only when nothing could be loaded. A failed next page (`loadMore.isFetchNextPageError`) or
    // background refresh keeps showing the rows already loaded.
    error: query.isLoadingError ? query.error : null,
    loadMore,
  };
};
