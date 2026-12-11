"use client";

import { useEffect, useRef } from "react";
import { Loader2 } from "lucide-react";

import { CharacterCard } from "@/components/character-card";
import { CharacterGridSkeleton } from "@/components/character-card-skeleton";
import { ErrorState } from "@/components/error-state";
import { Loader } from "@/components/loader";
import { Button } from "@/components/ui/button";
import { PAGE_STEP, useCharacters } from "@/hooks/use-characters";

const gridClass =
  "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5";

export function CharacterCatalog() {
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
  } = useCharacters();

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

  return (
    <section aria-busy={loadingMore} className="flex flex-col gap-8">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        Showing {characters.length} of {total} characters
      </p>

      <ul className={gridClass}>
        {characters.map((character, index) => (
          <li key={character.id}>
            <CharacterCard character={character} eager={index < 5} />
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
            That&apos;s everyone — all {characters.length} characters loaded.
          </p>
        )}
      </div>
    </section>
  );
}
