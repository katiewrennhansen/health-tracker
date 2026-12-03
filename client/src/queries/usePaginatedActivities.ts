import { useAuth } from "@clerk/react";
import { activityListSchema } from "@health-tracker/shared";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useCallback } from "react";
import { activitiesQueryKey } from "@/queries/useActivities";
import { useApi } from "@/queries/useApi";
import type { TableLoadMore } from "@/ui";
import { type DateRange, dateRangeQuery } from "@/utils/utils";

/** How many activities each page loads. */
export const activitiesPageSize = 10;

/**
 * The user's activities, newest first, loaded a page at a time for an infinitely scrolling list.
 * Optionally only those from `startDate` to `endDate` (`YYYY-MM-DD`, inclusive).
 *
 * Pass `loadMore` to the `Table` (`<Table loadMore={loadMore}>`): when the end of the rows scrolls
 * into view (or is still in view after a page loads), the next page loads, until a page comes back
 * short.
 */
export const usePaginatedActivities = (
  range: DateRange = {},
  pageSize = activitiesPageSize,
) => {
  const { userId } = useAuth();
  const api = useApi();
  const dates = dateRangeQuery(range);

  const query = useInfiniteQuery({
    // Under `activitiesQueryKey`, so saving or deleting an activity reloads the loaded pages too.
    queryKey: [...activitiesQueryKey, userId, "pages", dates, pageSize],
    enabled: !!userId,
    initialPageParam: 0,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams(dates);
      params.set("limit", String(pageSize));
      params.set("offset", String(pageParam));
      return api(`/activities?${params.toString()}`, {
        schema: activityListSchema,
      });
    },
    // A full page might have more after it; a short one is the end. The next page starts after
    // everything loaded so far.
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length < pageSize ? undefined : allPages.length * pageSize,
  });

  const { hasNextPage, isFetchingNextPage, fetchNextPage } = query;

  // A callback ref, so it starts watching when the element mounts and stops when it unmounts. It's
  // rebuilt after each page loads, which checks again whether the end is still in view.
  const loadMoreRef = useCallback(
    (element: HTMLElement | null) => {
      if (!element || !hasNextPage || isFetchingNextPage) return;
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
    [hasNextPage, isFetchingNextPage, fetchNextPage],
  );

  const loadMore: TableLoadMore = {
    watchEnd: loadMoreRef,
    hasNextPage,
    isFetchingNextPage,
  };

  return {
    activities: query.data?.pages.flat() ?? [],
    isPending: query.isPending,
    error: query.error,
    loadMore,
  };
};
