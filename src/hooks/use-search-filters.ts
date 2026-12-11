"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { activeFilters } from "@/lib/api";
import { EMPTY_FILTERS, type CharacterFilters } from "@/lib/types";

export const SEARCH_DEBOUNCE_MS = 400;

/** Stable identity for a set of filters (trimmed, empty ones ignored). */
export function filtersKey(filters: CharacterFilters) {
  return new URLSearchParams(activeFilters(filters)).toString();
}

/**
 * `draft` mirrors the form fields; `applied` is what the catalog searches for.
 * Text edits reach `applied` after a debounce, selects and reset apply at once.
 */
export function useSearchFilters() {
  const [draft, setDraft] = useState<CharacterFilters>(EMPTY_FILTERS);
  const [applied, setApplied] = useState<CharacterFilters>(EMPTY_FILTERS);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const apply = useCallback((next: CharacterFilters) => {
    // Keep the old object when nothing meaningful changed, so the
    // catalog doesn't refetch for e.g. an added trailing space.
    setApplied((prev) => (filtersKey(prev) === filtersKey(next) ? prev : next));
  }, []);

  // Latest draft for event handlers, so updates never run side effects
  // inside a state updater.
  const draftRef = useRef(draft);

  const update = useCallback(
    (patch: Partial<CharacterFilters>, { immediate = false } = {}) => {
      const next = { ...draftRef.current, ...patch };
      draftRef.current = next;
      setDraft(next);
      clearTimeout(timer.current);
      if (immediate) apply(next);
      else timer.current = setTimeout(() => apply(next), SEARCH_DEBOUNCE_MS);
    },
    [apply],
  );

  const reset = useCallback(() => {
    clearTimeout(timer.current);
    draftRef.current = EMPTY_FILTERS;
    setDraft(EMPTY_FILTERS);
    apply(EMPTY_FILTERS);
  }, [apply]);

  return { draft, applied, update, reset };
}
