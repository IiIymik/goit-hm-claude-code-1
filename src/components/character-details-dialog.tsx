"use client";

import { useState } from "react";
import Image from "next/image";
import { Clapperboard, Globe2, ImageOff, MapPin } from "lucide-react";

import { ErrorState } from "@/components/error-state";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  EPISODE_PREVIEW,
  useCharacterDetails,
  type CharacterDetails,
} from "@/hooks/use-character-details";
import {
  dateFormat,
  orFallback,
  plural,
  statusDot,
  statusLabel,
} from "@/lib/character-format";
import { cn } from "@/lib/utils";
import type { Character, Location } from "@/lib/types";

/**
 * Mobile: covers the whole viewport. `sm+`: centred card capped at 90dvh.
 * The body scrolls inside the popup (so the close button stays put); the
 * page behind it is scroll-locked by Base UI's modal dialog.
 */
const popupClass = cn(
  "inset-0 top-0 left-0 flex h-dvh max-h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none p-0 ring-0",
  "sm:inset-auto sm:top-1/2 sm:left-1/2 sm:h-auto sm:max-h-[90dvh] sm:w-full sm:max-w-2xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-xl sm:ring-1",
  "motion-reduce:data-open:zoom-in-100 motion-reduce:data-closed:zoom-out-100",
);

export function CharacterDetailsDialog({
  character,
  open,
  onOpenChange,
}: {
  /** Kept after closing so the content doesn't vanish mid-animation. */
  character: Character | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open && !!character} onOpenChange={onOpenChange}>
      <DialogContent className={popupClass}>
        {character && <DialogBody key={character.id} character={character} />}
      </DialogContent>
    </Dialog>
  );
}

function DialogBody({ character }: { character: Character }) {
  const details = useCharacterDetails(character);
  const episodes = character.episode.length;

  const facts: Array<[string, string]> = [
    ["Species", orFallback(character.species, "Unknown")],
    ["Type", orFallback(character.type)],
    ["Gender", character.gender === "unknown" ? "Unknown" : character.gender],
    ["Episodes", plural(episodes, "episode")],
    ["Created", dateFormat.format(new Date(character.created))],
  ];

  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
      <div className="grid gap-5 p-5 pt-14 sm:grid-cols-[minmax(0,14rem)_1fr] sm:p-6 sm:pr-12">
        <CharacterPhoto character={character} />
        <div className="flex min-w-0 flex-col gap-3">
          <DialogTitle className="text-2xl leading-tight font-semibold text-balance">
            {character.name}
          </DialogTitle>
          <Badge variant="secondary" className="gap-1.5 self-start">
            <span
              className={cn("size-2 rounded-full", statusDot[character.status])}
              aria-hidden
            />
            Status: {statusLabel(character.status)}
          </Badge>
          <DialogDescription className="sr-only">
            Details, locations and episodes of {character.name}.
          </DialogDescription>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            {facts.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-medium break-words">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="flex flex-col gap-6 border-t p-5 sm:p-6">
        {details.status === "error" ? (
          <ErrorState
            error={details.error}
            onRetry={details.retry}
            className="max-w-none"
          />
        ) : (
          <>
            <Section title="Locations">
              <div className="grid gap-3 sm:grid-cols-2">
                <LocationCard
                  icon={<Globe2 aria-hidden className="size-4" />}
                  label="Origin"
                  fallbackName={character.origin.name}
                  details={details}
                  pick={(d) => d.origin}
                />
                <LocationCard
                  icon={<MapPin aria-hidden className="size-4" />}
                  label="Last known location"
                  fallbackName={character.location.name}
                  details={details}
                  pick={(d) => d.location}
                />
              </div>
            </Section>

            <Section
              title={
                episodes > EPISODE_PREVIEW
                  ? `First ${EPISODE_PREVIEW} episodes`
                  : "Episodes"
              }
            >
              <EpisodeList details={details} total={episodes} />
            </Section>
          </>
        )}
      </div>
    </div>
  );
}

function CharacterPhoto({ character }: { character: Character }) {
  const [state, setState] = useState<"loading" | "loaded" | "error">("loading");
  return (
    <div className="relative mx-auto aspect-square w-full max-w-72 overflow-hidden rounded-lg bg-muted sm:max-w-none">
      {state === "loading" && (
        <Skeleton className="absolute inset-0 rounded-none" aria-hidden />
      )}
      {state === "error" ? (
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
          sizes="(min-width: 640px) 14rem, 18rem"
          onLoad={() => setState("loaded")}
          onError={() => setState("error")}
          className={cn(
            "object-cover transition-opacity duration-300",
            state === "loaded" ? "opacity-100" : "opacity-0",
          )}
        />
      )}
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
        {title}
      </h3>
      {children}
    </section>
  );
}

type Details = ReturnType<typeof useCharacterDetails>;

function LocationCard({
  icon,
  label,
  fallbackName,
  details,
  pick,
}: {
  icon: React.ReactNode;
  label: string;
  fallbackName: string;
  details: Details;
  pick: (d: CharacterDetails) => Location | null;
}) {
  const location = details.status === "success" ? pick(details.details) : null;
  const rows: Array<[string, string]> = location
    ? [
        ["Type", orFallback(location.type, "Unknown")],
        ["Dimension", orFallback(location.dimension, "Unknown")],
        ["Residents", String(location.residents.length)],
      ]
    : [];

  return (
    <div className="flex flex-col gap-2 rounded-lg border bg-muted/40 p-3">
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        {icon}
        {label}
      </p>
      <p className="font-medium">
        {location?.name ?? orFallback(fallbackName, "Unknown")}
      </p>
      {details.status === "loading" ? (
        <div className="flex flex-col gap-1.5" aria-hidden>
          <Skeleton className="h-3.5 w-3/4" />
          <Skeleton className="h-3.5 w-2/3" />
          <Skeleton className="h-3.5 w-1/3" />
        </div>
      ) : location ? (
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="font-medium break-words">{v}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="text-xs text-muted-foreground">
          No further details in the API.
        </p>
      )}
    </div>
  );
}

function EpisodeList({ details, total }: { details: Details; total: number }) {
  if (details.status === "loading") {
    return (
      <ul className="flex flex-col gap-2" aria-busy="true" aria-label="Loading episodes">
        {Array.from({ length: Math.min(total, EPISODE_PREVIEW) }, (_, i) => (
          <li key={i}>
            <Skeleton className="h-11 w-full" />
          </li>
        ))}
      </ul>
    );
  }
  if (details.status !== "success") return null;

  const { episodes } = details.details;
  if (episodes.length === 0) {
    return <p className="text-sm text-muted-foreground">No episodes listed.</p>;
  }
  const rest = total - episodes.length;

  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col gap-2">
        {episodes.map((ep) => (
          <li
            key={ep.id}
            className="flex items-center gap-3 rounded-lg border px-3 py-2"
          >
            <Clapperboard
              aria-hidden
              className="size-4 shrink-0 text-muted-foreground"
            />
            <span className="w-16 shrink-0 font-mono text-xs text-muted-foreground">
              {ep.episode}
            </span>
            <div className="min-w-0 flex-1 sm:flex sm:items-center sm:gap-3">
              <span className="block truncate font-medium sm:flex-1" title={ep.name}>
                {ep.name}
              </span>
              <span className="block text-xs text-muted-foreground sm:shrink-0">
                {ep.air_date}
              </span>
            </div>
          </li>
        ))}
      </ul>
      {rest > 0 && (
        <p className="text-sm text-muted-foreground">
          …and {plural(rest, "more episode")}.
        </p>
      )}
    </div>
  );
}
