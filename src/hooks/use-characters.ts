"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { ApiError, fetchCharacters } from "@/lib/api";
import type { Character, CharactersResponse } from "@/lib/types";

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

export function useCharacters() {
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

  const applyInitial = useCallback((data: CharactersResponse) => {
    setItems(data.results);
    setTotal(data.info.count);
    setNextPage(data.info.next ? 2 : null);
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
      fetchCharacters(1, signal).then(applyInitial, failInitial),
    [applyInitial, failInitial],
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
      const data = await fetchCharacters(nextPage, signal);
      const merged = [...items, ...data.results];
      setItems(merged);
      setTotal(data.info.count);
      setNextPage(data.info.next ? nextPage + 1 : null);
      setVisibleCount((v) => Math.min(v + PAGE_STEP, merged.length));
    } catch (err) {
      if (isAbort(err)) return;
      setLoadMoreError(toApiError(err));
    } finally {
      if (!signal.aborted) setLoadingMore(false);
    }
  }, [items, loadingMore, nextPage, visibleCount]);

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
