"use client";

import { useCallback, useEffect, useState } from "react";

import {
  ApiError,
  fetchEpisodes,
  fetchLocations,
  idFromUrl,
} from "@/lib/api";
import type { Character, Episode, Location } from "@/lib/types";

/** How many of the character's episodes the dialog lists. */
export const EPISODE_PREVIEW = 5;

export interface CharacterDetails {
  episodes: Episode[];
  /** `null` when the API has no such location ("unknown"). */
  origin: Location | null;
  location: Location | null;
}

type State =
  | { status: "loading" }
  | { status: "success"; details: CharacterDetails }
  | { status: "error"; error: ApiError };

/** Session cache so reopening a character is instant. */
const cache = new Map<number, CharacterDetails>();

async function loadDetails(
  character: Character,
  signal: AbortSignal,
): Promise<CharacterDetails> {
  const episodeIds = character.episode
    .slice(0, EPISODE_PREVIEW)
    .map(idFromUrl)
    .filter((id): id is number => id !== null);
  const originId = idFromUrl(character.origin.url);
  const locationId = idFromUrl(character.location.url);
  const locationIds = [originId, locationId].filter(
    (id): id is number => id !== null,
  );

  const [episodes, locations] = await Promise.all([
    fetchEpisodes(episodeIds, signal),
    fetchLocations(locationIds, signal),
  ]);
  const byId = (id: number | null) =>
    locations.find((l) => l.id === id) ?? null;
  return { episodes, origin: byId(originId), location: byId(locationId) };
}

/**
 * Episodes and locations for one character. Mount it per character
 * (`key={character.id}`) so switching characters starts from a clean state.
 */
export function useCharacterDetails(character: Character) {
  const [state, setState] = useState<State>(() => {
    const cached = cache.get(character.id);
    return cached ? { status: "success", details: cached } : { status: "loading" };
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (cache.has(character.id)) return;
    const controller = new AbortController();
    loadDetails(character, controller.signal).then(
      (details) => {
        cache.set(character.id, details);
        setState({ status: "success", details });
      },
      (err: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          status: "error",
          error:
            err instanceof ApiError
              ? err
              : new ApiError("network", "Something went wrong."),
        });
      },
    );
    return () => controller.abort();
  }, [character, attempt]);

  const retry = useCallback(() => {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  }, []);
  return { ...state, retry };
}
