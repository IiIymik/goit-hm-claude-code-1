"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { ApiError, fetchCharacters, type CharacterPage } from "@/lib/api";
import type { Character, CharacterFilters } from "@/lib/types";

export const PAGE_STEP = 10;

type Status = "loading" | "success" | "error";

function toApiError(err: unknown): ApiError {
  return err instanceof ApiError
    ? err
    : new ApiError("network", "Something went wrong.");
}

function isAbort(err: unknown) {
  return err instanceof DOMException && err.name === "AbortError";
}

/**
 * Paginated characters for one set of filters. Remount (via `key`) to
 * search with different filters — that resets all state cleanly.
 */
export function useCharacters(filters: CharacterFilters) {
  const [items, setItems] = useState<Character[]>([]);
  const [total, setTotal] = useState(0);
  const [visibleCount, setVisibleCount] = useState(0);
  const [nextPage, setNextPage] = useState<number | null>(1);
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<ApiError | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<ApiError | null>(null);

  const controllerRef = useRef<AbortController | null>(null);

  const newController = () => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    return controller;
  };

  const applyInitial = useCallback((data: CharacterPage) => {
    setItems(data.results);
    setTotal(data.count ?? data.results.length);
    setNextPage(data.nextPage);
    setVisibleCount(Math.min(PAGE_STEP, data.results.length));
    setStatus("success");
  }, []);

  const failInitial = useCallback((err: unknown) => {
    if (isAbort(err)) return;
    setError(toApiError(err));
    setStatus("error");
  }, []);

  /** Fetches page 1; state changes only once the request settles. */
  const startInitial = useCallback(
    (signal: AbortSignal) =>
      fetchCharacters(1, filters, { signal, minResults: PAGE_STEP }).then(
        applyInitial,
        failInitial,
      ),
    [applyInitial, failInitial, filters],
  );

  useEffect(() => {
    const controller = new AbortController();
    controllerRef.current = controller;
    void startInitial(controller.signal);
    // Abort whatever request is current on unmount — retry()/loadMore()
    // replace the controller, so the local one may already be stale.
    return () => controllerRef.current?.abort();
  }, [startInitial]);

  const retry = useCallback(() => {
    setError(null);
    setStatus("loading");
    void startInitial(newController().signal);
  }, [startInitial]);

  const loadMore = useCallback(async () => {
    if (loadingMore) return;
    setLoadMoreError(null);

    // Enough buffered items (API pages hold 20, we reveal 10 at a time).
    if (visibleCount + PAGE_STEP <= items.length || nextPage === null) {
      setVisibleCount((v) => Math.min(v + PAGE_STEP, items.length));
      return;
    }

    setLoadingMore(true);
    const { signal } = newController();
    try {
      // Ask for enough matches to fill the next step after the buffer.
      const minResults = visibleCount + PAGE_STEP - items.length;
      const data = await fetchCharacters(nextPage, filters, {
        signal,
        minResults,
      });
      const merged = [...items, ...data.results];
      // The total comes from page 1 only; later pages never overwrite it.
      setItems(merged);
      setNextPage(data.nextPage);
      setVisibleCount((v) => Math.min(v + PAGE_STEP, merged.length));
    } catch (err) {
      if (isAbort(err)) return;
      setLoadMoreError(toApiError(err));
    } finally {
      if (!signal.aborted) setLoadingMore(false);
    }
  }, [filters, items, loadingMore, nextPage, visibleCount]);

  return {
    characters: items.slice(0, visibleCount),
    total,
    status,
    error,
    retry,
    loadMore,
    loadingMore,
    loadMoreError,
    hasMore: visibleCount < items.length || nextPage !== null,
  };
}
