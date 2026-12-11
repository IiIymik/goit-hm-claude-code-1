"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageOff } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { Character, CharacterStatus } from "@/lib/types";

const statusDot: Record<CharacterStatus, string> = {
  Alive: "bg-emerald-500",
  Dead: "bg-red-500",
  unknown: "bg-zinc-500 dark:bg-zinc-400",
};

const dateFormat = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
});

/**
 * Overlay-mode only: rows fade/slide in one after another (delay from `--d`)
 * when the card is hovered or focused, and leave together without delay.
 */
const rowAnim =
  "overlay:opacity-0 overlay:transition-[translate,opacity] overlay:duration-500 overlay:ease-smooth overlay:motion-safe:translate-y-1.5 overlay:group-hover:translate-y-0 overlay:group-hover:opacity-100 overlay:group-hover:delay-(--d) overlay:group-focus:translate-y-0 overlay:group-focus:opacity-100 overlay:group-focus:delay-(--d)";

function orFallback(value: string, fallback = "Not specified") {
  const trimmed = value.trim();
  return trimmed && trimmed.toLowerCase() !== "unknown" ? trimmed : fallback;
}

export function CharacterCard({
  character,
  eager = false,
}: {
  character: Character;
  /** Load the image immediately (cards visible above the fold). */
  eager?: boolean;
}) {
  const [imageState, setImageState] = useState<"loading" | "loaded" | "error">(
    "loading",
  );
  const episodes = character.episode.length;
  const detailsId = `character-${character.id}-details`;

  const details: Array<[string, string]> = [
    ["Species", orFallback(character.species, "Unknown")],
    ["Type", orFallback(character.type)],
    ["Gender", character.gender === "unknown" ? "Unknown" : character.gender],
    ["Origin", orFallback(character.origin.name, "Unknown")],
    ["Last seen", orFallback(character.location.name, "Unknown")],
    ["Episodes", `${episodes} ${episodes === 1 ? "episode" : "episodes"}`],
    ["Created", dateFormat.format(new Date(character.created))],
  ];

  return (
    <Card
      className="group relative gap-0 py-0 outline-none transition-[box-shadow,translate] duration-500 ease-smooth focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background overlay:hover:shadow-xl overlay:motion-safe:hover:-translate-y-1"
      tabIndex={0}
      role="article"
      aria-label={character.name}
      aria-describedby={detailsId}
    >
      <div className="relative aspect-square overflow-hidden bg-muted">
        {imageState === "loading" && (
          <Skeleton className="absolute inset-0 rounded-none" aria-hidden />
        )}
        {imageState === "error" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted-foreground">
            <ImageOff className="size-10" aria-hidden />
            <span className="text-xs">Image unavailable</span>
          </div>
        ) : (
          <Image
            src={character.image}
            alt={character.name}
            fill
            unoptimized
            loading={eager ? "eager" : "lazy"}
            sizes="(min-width: 1536px) 20vw, (min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            onLoad={() => setImageState("loaded")}
            onError={() => setImageState("error")}
            className={cn(
              "object-cover transition-[scale,opacity] duration-700 ease-smooth overlay:motion-safe:group-hover:scale-105 overlay:motion-safe:group-focus:scale-105",
              imageState === "loaded" ? "opacity-100" : "opacity-0",
            )}
          />
        )}
      </div>

      <div className="px-4 py-3">
        <h2 className="truncate text-base font-semibold" title={character.name}>
          {character.name}
        </h2>
      </div>

      {/*
        Touch / narrow screens: details are always visible under the name.
        `overlay:` (wide screen + mouse): a square layer over the image whose
        panel slides up on hover or keyboard focus.
      */}
      <div className="overlay:pointer-events-none overlay:absolute overlay:inset-x-0 overlay:top-0 overlay:flex overlay:aspect-square overlay:flex-col overlay:justify-end overlay:overflow-hidden">
        <div
          id={detailsId}
          className={cn(
            "flex flex-col gap-2 border-t px-4 pt-3 pb-4",
            "overlay:pointer-events-auto overlay:max-h-full overlay:overflow-y-auto overlay:border-0 overlay:bg-linear-to-t overlay:from-black/90 overlay:via-black/80 overlay:to-black/55 overlay:pt-6 overlay:text-white",
            "overlay:opacity-0 overlay:transition-[translate,opacity] overlay:duration-500 overlay:ease-smooth overlay:will-change-[translate,opacity] overlay:motion-safe:translate-y-full",
            "overlay:group-hover:translate-y-0 overlay:group-hover:opacity-100 overlay:group-focus:translate-y-0 overlay:group-focus:opacity-100",
          )}
        >
          <Badge
            variant="secondary"
            className={cn("gap-1.5 overlay:bg-white/15 overlay:text-white", rowAnim)}
            style={{ "--d": "60ms" } as React.CSSProperties}
          >
            <span
              className={cn("size-2 rounded-full", statusDot[character.status])}
              aria-hidden
            />
            Status: {character.status === "unknown" ? "Unknown" : character.status}
          </Badge>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
            {details.map(([label, value], i) => {
              const delay = { "--d": `${100 + i * 35}ms` } as React.CSSProperties;
              return (
                <div key={label} className="contents">
                  <dt
                    className={cn("text-muted-foreground overlay:text-white/60", rowAnim)}
                    style={delay}
                  >
                    {label}
                  </dt>
                  <dd
                    className={cn("truncate font-medium", rowAnim)}
                    style={delay}
                    title={value}
                  >
                    {value}
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>
      </div>
    </Card>
  );
}
