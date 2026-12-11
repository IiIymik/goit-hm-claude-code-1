"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ImageOff } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  dateFormat,
  orFallback,
  plural,
  statusDot,
  statusLabel,
} from "@/lib/character-format";
import { cn } from "@/lib/utils";
import type { Character } from "@/lib/types";

/**
 * Overlay-mode only: rows fade/slide in one after another (delay from `--d`)
 * when the card is hovered or focused, and leave together without delay.
 */
const rowAnim =
  "overlay:opacity-0 overlay:transition-[translate,opacity] overlay:duration-500 overlay:ease-smooth overlay:motion-safe:translate-y-1.5 overlay:group-hover:translate-y-0 overlay:group-hover:opacity-100 overlay:group-hover:delay-(--d) overlay:group-focus-within:translate-y-0 overlay:group-focus-within:opacity-100 overlay:group-focus-within:delay-(--d)";

export function CharacterCard({
  character,
  eager = false,
  onOpen,
}: {
  character: Character;
  /** Opens the details dialog (click, Enter or Space). */
  onOpen?: (character: Character) => void;
  /** Load the image immediately (cards visible above the fold). */
  eager?: boolean;
}) {
  const [imageState, setImageState] = useState<"loading" | "loaded" | "error">(
    "loading",
  );
  const episodes = character.episode.length;
  const detailsId = `character-${character.id}-details`;
  const triggerRef = useRef<HTMLButtonElement>(null);

  const details: Array<[string, string]> = [
    ["Species", orFallback(character.species, "Unknown")],
    ["Type", orFallback(character.type)],
    ["Gender", character.gender === "unknown" ? "Unknown" : character.gender],
    ["Origin", orFallback(character.origin.name, "Unknown")],
    ["Last seen", orFallback(character.location.name, "Unknown")],
    ["Episodes", plural(episodes, "episode")],
    ["Created", dateFormat.format(new Date(character.created))],
  ];

  return (
    <Card
      className={cn(
        "group relative gap-0 py-0 outline-none transition-[box-shadow,translate] duration-500 ease-smooth focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background overlay:hover:shadow-xl overlay:motion-safe:hover:-translate-y-1",
        onOpen && "cursor-pointer has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-background",
      )}
      tabIndex={onOpen ? undefined : 0}
      role="article"
      aria-label={character.name}
      aria-describedby={onOpen ? undefined : detailsId}
      onClick={onOpen && (() => {
        // The overlay stays scrollable above the button and also opens on click.
        triggerRef.current?.focus({ preventScroll: true });
        onOpen(character);
      })}
    >
      {onOpen && (
        <button
          ref={triggerRef}
          type="button"
          className="absolute inset-0 z-10 cursor-pointer outline-none"
          aria-label={`View details for ${character.name}`}
          aria-describedby={detailsId}
          aria-haspopup="dialog"
        />
      )}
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
              "object-cover transition-[scale,opacity] duration-700 ease-smooth overlay:motion-safe:group-hover:scale-105 overlay:motion-safe:group-focus-within:scale-105",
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
      <div className="overlay:pointer-events-none overlay:absolute overlay:inset-x-0 overlay:top-0 overlay:z-20 overlay:flex overlay:aspect-square overlay:flex-col overlay:justify-end overlay:overflow-hidden">
        <div
          id={detailsId}
          className={cn(
            "flex flex-col gap-2 border-t px-4 pt-3 pb-4",
            "overlay:pointer-events-auto overlay:max-h-full overlay:overflow-y-auto overlay:border-0 overlay:bg-linear-to-t overlay:from-black/90 overlay:via-black/80 overlay:to-black/55 overlay:pt-6 overlay:text-white",
            "overlay:opacity-0 overlay:transition-[translate,opacity] overlay:duration-500 overlay:ease-smooth overlay:will-change-[translate,opacity] overlay:motion-safe:translate-y-full",
            "overlay:group-hover:translate-y-0 overlay:group-hover:opacity-100 overlay:group-focus-within:translate-y-0 overlay:group-focus-within:opacity-100",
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
            Status: {statusLabel(character.status)}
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
