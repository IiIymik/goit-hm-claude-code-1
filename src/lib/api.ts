import type { Character, CharactersResponse } from "@/lib/types";

const DEFAULT_API_BASE = "https://rickandmortyapi.com/api";

// `||` so an empty value falls back too; strip trailing slashes to avoid `//character`.
export const API_BASE = (
  process.env.NEXT_PUBLIC_API_BASE?.trim() || DEFAULT_API_BASE
).replace(/\/+$/, "");

const REQUEST_TIMEOUT_MS = 10_000;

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
 * Fetches one page (20 items) of characters.
 * Throws `ApiError` for network / timeout / HTTP / malformed-response failures.
 * Re-throws the original AbortError when the caller's `signal` aborts.
 */
export async function fetchCharacters(
  page: number,
  signal?: AbortSignal,
): Promise<CharactersResponse> {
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
      res = await fetch(`${API_BASE}/character?page=${page}`, {
        signal: linked.signal,
        headers: { Accept: "application/json" },
      });
    } catch (err) {
      return fail(err, new ApiError("network", "The server is not responding."));
    }

    if (!res.ok) {
      throw new ApiError(
        "http",
        `The API responded with HTTP ${res.status}.`,
        res.status,
      );
    }

    let data: unknown;
    try {
      // The body can still be downloading when the timeout fires.
      data = await res.json();
    } catch (err) {
      return fail(
        err,
        new ApiError("invalid", "The API returned an unreadable response."),
      );
    }

    const parsed = parseCharactersResponse(data);
    if (!parsed) {
      throw new ApiError("invalid", "The API returned unexpected data.");
    }
    return parsed;
  } finally {
    linked.dispose();
  }
}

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
