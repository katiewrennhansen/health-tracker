import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, type Mock, vi } from "vitest";
import { adviceQueryKey } from "@/queries/useAdvice";
import { summaryQueryKey } from "@/queries/useMonthSummary";
import type { DateRange } from "@/utils/utils";

/**
 * Runs a query or mutation hook with a fresh query cache (no retries, so a failure shows at once).
 * Returns renderHook's result plus a spy on the cache's `invalidateQueries`.
 */
export const renderQueryHook = <R,>(hook: () => R) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const invalidate = vi.spyOn(queryClient, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { ...renderHook(hook, { wrapper }), invalidate };
};

/** The stand-ins a hook test sets up with vi.mock: the `api` function and Clerk's auth state. */
type Mocks = { api: Mock; auth: { userId: string | null } };

/**
 * Tests for a list hook (useAlcohol, useIllnesses, ...): which URL it asks for, with and without
 * dates, that it waits for a signed-in user, and that it returns what the API sends.
 */
export const describeListQuery = (
  name: string,
  useList: (range?: DateRange) => { data?: unknown },
  path: string,
  { api, auth }: Mocks,
) => {
  describe(name, () => {
    const requestedPath = async () => {
      await waitFor(() => {
        expect(api).toHaveBeenCalled();
      });
      return api.mock.lastCall?.[0] as string;
    };

    it("asks for the whole list when no dates are given", async () => {
      api.mockResolvedValue([]);
      renderQueryHook(() => useList());

      expect(await requestedPath()).toBe(path);
    });

    it("sends the dates as query params, leaving out empty ones", async () => {
      api.mockResolvedValue([]);
      renderQueryHook(() => useList({ startDate: "2026-03-01", endDate: "" }));

      expect(await requestedPath()).toBe(`${path}?startDate=2026-03-01`);
    });

    it("returns the list the API sends", async () => {
      api.mockResolvedValue([{ id: "e1" }]);
      const { result } = renderQueryHook(() => useList());

      await waitFor(() => {
        expect(result.current.data).toEqual([{ id: "e1" }]);
      });
    });

    it("asks for nothing until a user is signed in", () => {
      auth.userId = null;
      renderQueryHook(() => useList());

      expect(api).not.toHaveBeenCalled();
    });
  });
};

/** A mutation as the hooks return it; tests call it with plain test values. */
type AnyMutation = { mutateAsync: (variables: never) => Promise<unknown> };

/**
 * Tests for a create/update/delete mutations hook (useAlcoholMutations, ...): the request each one
 * sends, and that a save refreshes the list, today's advice and the summaries (and a failed one doesn't).
 */
export const describeCrudMutations = (
  name: string,
  useMutations: () => Record<string, AnyMutation>,
  names: { create: string; update: string; delete?: string },
  path: string,
  queryKey: readonly unknown[],
  { api }: Pick<Mocks, "api">,
) => {
  describe(name, () => {
    /** Runs one of the hook's mutations with `variables` and waits for it to settle. */
    const run = async (mutation: string, variables: unknown) => {
      const rendered = renderQueryHook(useMutations);
      const result = rendered.result.current[mutation];
      if (!result) throw new Error(`The hook has no ${mutation}`);
      let error: unknown;
      await act(() =>
        result.mutateAsync(variables as never).catch((e: unknown) => {
          error = e;
        }),
      );
      return { ...rendered, error };
    };

    it(`${names.create} POSTs the new entry, then refreshes the list, today's advice and the summaries`, async () => {
      api.mockResolvedValue({ id: "e1" });
      const { invalidate } = await run(names.create, { note: "new" });

      expect(api).toHaveBeenCalledWith(path, {
        method: "POST",
        body: { note: "new" },
        schema: expect.anything() as unknown,
      });
      expect(invalidate).toHaveBeenCalledWith({ queryKey });
      expect(invalidate).toHaveBeenCalledWith({ queryKey: adviceQueryKey });
      expect(invalidate).toHaveBeenCalledWith({ queryKey: summaryQueryKey });
    });

    it(`${names.update} PATCHes only the changed fields, then refreshes`, async () => {
      api.mockResolvedValue({ id: "e1" });
      const { invalidate } = await run(names.update, {
        id: "e1",
        patch: { note: "changed" },
      });

      expect(api).toHaveBeenCalledWith(`${path}/e1`, {
        method: "PATCH",
        body: { note: "changed" },
        schema: expect.anything() as unknown,
      });
      expect(invalidate).toHaveBeenCalledWith({ queryKey });
    });

    if (names.delete) {
      const deleteName = names.delete;
      it(`${deleteName} DELETEs the entry, then refreshes`, async () => {
        api.mockResolvedValue(undefined);
        const { invalidate } = await run(deleteName, "e1");

        expect(api).toHaveBeenCalledWith(`${path}/e1`, { method: "DELETE" });
        expect(invalidate).toHaveBeenCalledWith({ queryKey });
        expect(invalidate).toHaveBeenCalledWith({ queryKey: adviceQueryKey });
        expect(invalidate).toHaveBeenCalledWith({ queryKey: summaryQueryKey });
      });
    }

    it("passes on a failed save and leaves the cache alone", async () => {
      api.mockRejectedValue(new Error("POST failed with 500"));
      const { invalidate, error } = await run(names.create, { note: "new" });

      expect(error).toEqual(new Error("POST failed with 500"));
      expect(invalidate).not.toHaveBeenCalled();
    });
  });
};

/**
 * Tests for a thin paginated wrapper (usePaginatedAlcohol, ...): it hands its endpoint, schema,
 * cache key and date range to the stand-in `usePaginatedList`.
 */
export const describePaginatedWrapper = (
  name: string,
  useWrapper: (range?: DateRange) => unknown,
  expected: { path: string; queryKey: readonly unknown[]; schema: unknown },
  usePaginatedList: Mock,
) => {
  describe(name, () => {
    it("loads its list a page at a time, for the given dates", () => {
      const range = { startDate: "2026-03-01", endDate: "2026-03-31" };
      renderHook(() => useWrapper(range));

      expect(usePaginatedList).toHaveBeenCalledWith({ ...expected, range });
    });

    it("asks for every date when no range is given", () => {
      renderHook(() => useWrapper());

      expect(usePaginatedList).toHaveBeenCalledWith({ ...expected, range: {} });
    });
  });
};
