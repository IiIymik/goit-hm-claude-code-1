import {
  SPECIES,
  type Character,
  type CharacterFilters,
  type CharactersResponse,
  type Episode,
  type Location,
} from "@/lib/types";

const DEFAULT_API_BASE = "https://rickandmortyapi.com/api";

// `||` so an empty value falls back too; strip trailing slashes to avoid `//character`.
export const API_BASE = (
  process.env.NEXT_PUBLIC_API_BASE?.trim() || DEFAULT_API_BASE
).replace(/\/+$/, "");

const REQUEST_TIMEOUT_MS = 10_000;
const NOT_FOUND = Symbol("not found");

export type ApiErrorKind = "network" | "timeout" | "http" | "invalid";

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status?: number;

  constructor(kind: ApiErrorKind, message: string, status?: number) {
    super(message);
    this.name = "ApiError";
    this.kind = kind;
    this.status = status;
  }
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null;

const isNamedRef = (v: unknown) => isObject(v) && typeof v.name === "string";

/** True when an item has every field the card renders. */
function isValidCharacter(v: unknown): v is Character {
  return (
    isObject(v) &&
    typeof v.id === "number" &&
    typeof v.name === "string" &&
    typeof v.status === "string" &&
    typeof v.species === "string" &&
    typeof v.type === "string" &&
    typeof v.gender === "string" &&
    typeof v.image === "string" &&
    Array.isArray(v.episode) &&
    isNamedRef(v.origin) &&
    isNamedRef(v.location) &&
    typeof v.created === "string" &&
    !Number.isNaN(Date.parse(v.created))
  );
}

/**
 * Validates the envelope and drops malformed items so one bad record
 * can't crash rendering. Returns null when the envelope itself is wrong.
 */
function parseCharactersResponse(data: unknown): CharactersResponse | null {
  if (!isObject(data) || !isObject(data.info) || !Array.isArray(data.results)) {
    return null;
  }
  const { info } = data;
  if (typeof info.count !== "number") return null;
  return {
    info: {
      count: info.count,
      pages: typeof info.pages === "number" ? info.pages : 0,
      next: typeof info.next === "string" ? info.next : null,
      prev: typeof info.prev === "string" ? info.prev : null,
    },
    results: data.results.filter(isValidCharacter),
  };
}

/**
 * Links the caller's signal and a timeout into one controller.
 * Done by hand because `AbortSignal.any` is missing in Safari < 17.4 / Chrome < 116.
 */
function linkSignals(signal: AbortSignal | undefined, ms: number) {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort(new DOMException("Request timed out", "TimeoutError"));
  }, ms);
  const onAbort = () => controller.abort(signal?.reason);
  if (signal?.aborted) onAbort();
  else signal?.addEventListener("abort", onAbort, { once: true });

  return {
    signal: controller.signal,
    timedOut: () => timedOut,
    dispose: () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
    },
  };
}

/**
 * GETs `${API_BASE}${path}` and returns the parsed JSON body.
 * With `allowNotFound`, a 404 resolves to `NOT_FOUND` instead of throwing.
 * Throws `ApiError` for network / timeout / HTTP / unreadable-body failures.
 * Re-throws the original AbortError when the caller's `signal` aborts.
 */
async function fetchJson(
  path: string,
  signal?: AbortSignal,
  { allowNotFound = false }: { allowNotFound?: boolean } = {},
): Promise<unknown> {
  const linked = linkSignals(signal, REQUEST_TIMEOUT_MS);

  /** Maps a failure to the right error, keeping the caller's own abort as is. */
  const fail = (err: unknown, fallback: ApiError): never => {
    if (signal?.aborted) throw err;
    if (linked.timedOut()) {
      throw new ApiError("timeout", "The server took too long to respond.");
    }
    throw fallback;
  };

  try {
    let res: Response;
    try {
      res = await fetch(`${API_BASE}${path}`, {
        signal: linked.signal,
        headers: { Accept: "application/json" },
      });
    } catch (err) {
      return fail(err, new ApiError("network", "The server is not responding."));
    }

    if (res.status === 404 && allowNotFound) return NOT_FOUND;

    if (!res.ok) {
      throw new ApiError(
        "http",
        `The API responded with HTTP ${res.status}.`,
        res.status,
      );
    }

    try {
      // The body can still be downloading when the timeout fires.
      return await res.json();
    } catch (err) {
      return fail(
        err,
        new ApiError("invalid", "The API returned an unreadable response."),
      );
    }
  } finally {
    linked.dispose();
  }
}

/** Trimmed, non-empty filters only. */
export function activeFilters(filters: CharacterFilters) {
  return (Object.entries(filters) as [keyof CharacterFilters, string][])
    .map(([key, value]): [keyof CharacterFilters, string] => [key, value.trim()])
    .filter(([, value]) => value !== "");
}

const EMPTY_RESPONSE: CharactersResponse = {
  info: { count: 0, pages: 0, next: null, prev: null },
  results: [],
};

/**
 * Fetches one raw API page (20 items) for `filters`.
 * A 404 on page 1 of a filtered query means "nothing found" and resolves to an
 * empty page; on later pages it stays an error, so loaded results are kept.
 */
async function fetchCharactersPage(
  page: number,
  filters: CharacterFilters,
  signal?: AbortSignal,
): Promise<CharactersResponse> {
  const active = activeFilters(filters);
  const params = new URLSearchParams([["page", String(page)], ...active]);
  // The API answers 404 {"error":"There is nothing here"} when no character matches.
  const data = await fetchJson(`/character?${params}`, signal, {
    allowNotFound: page === 1 && active.length > 0,
  });
  if (data === NOT_FOUND) return EMPTY_RESPONSE;

  const parsed = parseCharactersResponse(data);
  if (!parsed) {
    throw new ApiError("invalid", "The API returned unexpected data.");
  }
  return parsed;
}

const isAbortError = (err: unknown) =>
  err instanceof DOMException && err.name === "AbortError";

export interface CharacterPage {
  /** Total matches; only computed for page 1, `null` for later pages. */
  count: number | null;
  results: Character[];
  /** API page to request next, or `null` when everything is loaded. */
  nextPage: number | null;
}

/** Species that contain `species` as a substring, e.g. Human → Humanoid. */
function widerSpecies(species: CharacterFilters["species"]) {
  if (!species) return [];
  const needle = species.toLowerCase();
  return SPECIES.filter((s) => s !== species && s.toLowerCase().includes(needle));
}

/**
 * Number of matches to subtract from the API's count for an exact species
 * match. Only a correction: if a request fails, the count stays uncorrected.
 */
async function excludedCount(
  filters: CharacterFilters,
  wider: readonly string[],
  signal?: AbortSignal,
) {
  const counts = await Promise.all(
    wider.map((species) =>
      fetchCharactersPage(1, { ...filters, species } as CharacterFilters, signal)
        .then((data) => data.info.count)
        .catch((err: unknown) => {
          if (isAbortError(err) || signal?.aborted) throw err;
          return 0;
        }),
    ),
  );
  return counts.reduce((sum, n) => sum + n, 0);
}

/**
 * Fetches characters matching `filters`, starting at API page `page`.
 *
 * Species is matched exactly. The API matches it by substring ("Human" also
 * returns "Humanoid"), so such results are dropped here, and further API
 * pages are fetched until at least `minResults` matches are collected or
 * the list ends. On page 1 the count is corrected by subtracting the matches
 * of every longer species.
 */
export async function fetchCharacters(
  page: number,
  filters: CharacterFilters,
  { signal, minResults = 1 }: { signal?: AbortSignal; minResults?: number } = {},
): Promise<CharacterPage> {
  const { species } = filters;
  const wider = widerSpecies(species);

  if (wider.length === 0) {
    const data = await fetchCharactersPage(page, filters, signal);
    return {
      count: page === 1 ? data.info.count : null,
      results: data.results,
      nextPage: data.info.next ? page + 1 : null,
    };
  }

  const excludedPromise =
    page === 1 ? excludedCount(filters, wider, signal) : Promise.resolve(0);
  // Don't leave a rejection unobserved if the page request throws first.
  excludedPromise.catch(() => {});

  const results: Character[] = [];
  let current: number | null = page;
  let rawCount = 0;
  while (current !== null && results.length < minResults) {
    const data = await fetchCharactersPage(current, filters, signal);
    if (current === page) rawCount = data.info.count;
    results.push(...data.results.filter((c) => c.species === species));
    current = data.info.next ? current + 1 : null;
    // Page 1 with no exact match at all: stop instead of scanning every page.
    if (page === 1 && current !== null && results.length === 0) {
      const excluded = await excludedPromise;
      if (rawCount - excluded <= 0) current = null;
    }
  }

  return {
    count:
      page === 1 ? Math.max(0, rawCount - (await excludedPromise)) : null,
    results,
    nextPage: current,
  };
}

/** Numeric id at the end of an API resource URL, e.g. `.../location/20` → 20. */
export function idFromUrl(url: string): number | null {
  const match = /\/(\d+)\/?$/.exec(url);
  return match ? Number(match[1]) : null;
}

function isValidEpisode(v: unknown): v is Episode {
  return (
    isObject(v) &&
    typeof v.id === "number" &&
    typeof v.name === "string" &&
    typeof v.air_date === "string" &&
    typeof v.episode === "string"
  );
}

function isValidLocation(v: unknown): v is Location {
  return (
    isObject(v) &&
    typeof v.id === "number" &&
    typeof v.name === "string" &&
    typeof v.type === "string" &&
    typeof v.dimension === "string" &&
    Array.isArray(v.residents)
  );
}

/**
 * Fetches several resources of one kind in a single request (`/episode/1,2,3`).
 * The API returns a bare object for one id and an array for several, so the
 * result is normalised to an array in request order. Every requested ID must
 * have a valid resource before the result can be cached.
 */
async function fetchMany<T extends { id: number }>(
  resource: "episode" | "location",
  ids: number[],
  isValid: (v: unknown) => v is T,
  signal?: AbortSignal,
): Promise<T[]> {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return [];
  const data = await fetchJson(`/${resource}/${unique.join(",")}`, signal);
  const items: unknown[] = Array.isArray(data) ? data : [data];
  const byId = new Map(items.filter(isValid).map((item) => [item.id, item]));
  return unique.map((id) => {
    const item = byId.get(id);
    if (!item) {
      throw new ApiError("invalid", "The API returned unexpected data.");
    }
    return item;
  });
}

export const fetchEpisodes = (ids: number[], signal?: AbortSignal) =>
  fetchMany("episode", ids, isValidEpisode, signal);

export const fetchLocations = (ids: number[], signal?: AbortSignal) =>
  fetchMany("location", ids, isValidLocation, signal);

export function describeError(error: ApiError): {
  title: string;
  description: string;
} {
  switch (error.kind) {
    case "network":
      return {
        title: "Can't reach the server",
        description:
          "The Rick and Morty API is not responding. Check your internet connection and try again.",
      };
    case "timeout":
      return {
        title: "The server is taking too long",
        description:
          "The request timed out. Your connection may be slow or the API may be overloaded.",
      };
    case "http":
      return {
        title: `The API returned an error (HTTP ${error.status})`,
        description:
          error.status && error.status >= 500
            ? "The Rick and Morty API is having problems right now. Please try again in a moment."
            : "The request could not be completed. Please try again.",
      };
    case "invalid":
      return {
        title: "Unexpected response from the API",
        description: "We received data we couldn't read. Please try again.",
      };
  }
}
