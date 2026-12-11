import type { CharacterStatus } from "@/lib/types";

export const statusDot: Record<CharacterStatus, string> = {
  Alive: "bg-emerald-500",
  Dead: "bg-red-500",
  unknown: "bg-zinc-500 dark:bg-zinc-400",
};

export const statusLabel = (status: CharacterStatus) =>
  status === "unknown" ? "Unknown" : status;

export const dateFormat = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
});

/** Trimmed value, or `fallback` when it's empty or "unknown". */
export function orFallback(value: string, fallback = "Not specified") {
  const trimmed = value.trim();
  return trimmed && trimmed.toLowerCase() !== "unknown" ? trimmed : fallback;
}

export const plural = (n: number, word: string) =>
  `${n} ${n === 1 ? word : `${word}s`}`;
