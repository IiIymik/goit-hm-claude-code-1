"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, RotateCcw, SearchX } from "lucide-react";

import { CharacterCard } from "@/components/character-card";
import { CharacterGridSkeleton } from "@/components/character-card-skeleton";
import { CharacterDetailsDialog } from "@/components/character-details-dialog";
import { CharacterSearch } from "@/components/character-search";
import { ErrorState } from "@/components/error-state";
import { Loader } from "@/components/loader";
import { Button } from "@/components/ui/button";
import { PAGE_STEP, useCharacters } from "@/hooks/use-characters";
import { filtersKey, useSearchFilters } from "@/hooks/use-search-filters";
import { activeFilters } from "@/lib/api";
import type { Character, CharacterFilters } from "@/lib/types";

const gridClass =
  "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5";

const FILTER_LABELS: Record<keyof CharacterFilters, string> = {
  name: "name",
  status: "status",
  species: "species",
  gender: "gender",
};

export function CharacterCatalog() {
  const { draft, applied, update, reset } = useSearchFilters();
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Both reset buttons disappear or get disabled when clicked, so move focus
  // to the first search field instead of letting it fall back to <body>.
  const resetAndFocus = useCallback(() => {
    reset();
    nameInputRef.current?.focus();
  }, [reset]);

  return (
    <div className="flex flex-col gap-6">
      <CharacterSearch
        filters={draft}
        onChange={update}
        onReset={resetAndFocus}
        canReset={activeFilters(draft).length > 0}
        nameInputRef={nameInputRef}
      />
      {/* A new key remounts the results, resetting pagination and aborting
          the previous search's request. */}
      <CharacterResults
        key={filtersKey(applied)}
        filters={applied}
        onReset={resetAndFocus}
      />
    </div>
  );
}

function NothingFound({
  filters,
  onReset,
}: {
  filters: CharacterFilters;
  onReset: () => void;
}) {
  const query = activeFilters(filters).map(([key, value], i) => (
    <span key={key}>
      {i > 0 && ", "}
      {FILTER_LABELS[key]}{" "}
      <span className="font-medium text-foreground">“{value}”</span>
    </span>
  ));
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
      <SearchX aria-hidden className="size-10 text-muted-foreground" />
      <h2 className="text-lg font-semibold">No characters found</h2>
      <p className="max-w-xl text-muted-foreground">
        {query.length > 0 ? (
          <>Nothing matches {query}. Try a different spelling or fewer filters.</>
        ) : (
          "The API returned no characters."
        )}
      </p>
      <Button variant="outline" onClick={onReset}>
        <RotateCcw aria-hidden />
        Reset filters
      </Button>
    </div>
  );
}

function CharacterResults({
  filters,
  onReset,
}: {
  filters: CharacterFilters;
  onReset: () => void;
}) {
  const isFiltered = activeFilters(filters).length > 0;
  const {
    characters,
    total,
    status,
    error,
    retry,
    loadMore,
    loadingMore,
    loadMoreError,
    hasMore,
  } = useCharacters(filters);

  // `selected` outlives `open` so the dialog keeps its content while closing.
  const [selected, setSelected] = useState<Character | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const openDetails = useCallback((character: Character) => {
    setSelected(character);
    setDialogOpen(true);
  }, []);

  // When the last page arrives the focused Load more button unmounts; move
  // focus to the end message so keyboard users don't jump back to the top.
  const loadMoreFocused = useRef(false);
  const endRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (status === "success" && !hasMore && loadMoreFocused.current) {
      loadMoreFocused.current = false;
      endRef.current?.focus();
    }
  }, [status, hasMore]);

  if (status === "loading") {
    return (
      <section aria-busy="true" className="flex flex-col gap-6">
        <Loader label="Loading characters…" className="py-2" />
        <ul className={gridClass}>
          <CharacterGridSkeleton count={PAGE_STEP} />
        </ul>
      </section>
    );
  }

  if (status === "error" && error) {
    return (
      <section className="flex justify-center py-16">
        <ErrorState error={error} onRetry={retry} />
      </section>
    );
  }

  if (total === 0) {
    return (
      <section aria-live="polite">
        <NothingFound filters={filters} onReset={onReset} />
      </section>
    );
  }

  return (
    <section aria-busy={loadingMore} className="flex flex-col gap-8">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {isFiltered ? (
          <>
            Found{" "}
            <span className="font-medium text-foreground">{total}</span>{" "}
            {total === 1 ? "character" : "characters"}
          </>
        ) : (
          <>
            Showing {characters.length} of {total} characters
          </>
        )}
      </p>

      <ul className={gridClass}>
        {characters.map((character, index) => (
          <li key={character.id}>
            <CharacterCard
              character={character}
              eager={index < 5}
              onOpen={openDetails}
            />
          </li>
        ))}
        {loadingMore && <CharacterGridSkeleton count={PAGE_STEP} />}
      </ul>

      <div className="flex flex-col items-center gap-4">
        {loadMoreError && <ErrorState error={loadMoreError} />}
        {hasMore ? (
          <Button
            size="lg"
            className="min-w-40"
            onClick={loadMore}
            onFocus={() => (loadMoreFocused.current = true)}
            onBlur={() => (loadMoreFocused.current = false)}
            disabled={loadingMore}
            focusableWhenDisabled
            aria-label={loadingMore ? "Loading more characters" : undefined}
          >
            {loadingMore ? (
              <>
                <Loader2 className="animate-spin" aria-hidden />
                Loading…
              </>
            ) : loadMoreError ? (
              "Try again"
            ) : (
              "Load more"
            )}
          </Button>
        ) : (
          <p
            ref={endRef}
            tabIndex={-1}
            className="rounded-md px-2 text-sm text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {characters.length === 1
              ? "That’s the only match — 1 character loaded."
              : `That’s everyone — all ${characters.length} characters loaded.`}
          </p>
        )}
      </div>

      <CharacterDetailsDialog
        character={selected}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
      />
    </section>
  );
}
