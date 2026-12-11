import { CharacterCatalog } from "@/components/character-catalog";
import { ThemeToggle } from "@/components/theme-toggle";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-8 px-4 py-10 sm:px-6 lg:px-10">
      <header className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Rick and Morty characters
          </h1>
          <ThemeToggle />
        </div>
        <p className="max-w-2xl text-muted-foreground">
          <span className="overlay:hidden">
            Every card shows the character&apos;s details. Tap a card for
            locations and episodes.
          </span>
          <span className="hidden overlay:inline">
            Hover over a card or move to it with the Tab key to see more about
            a character. Click it or press Enter for full details.
          </span>
        </p>
      </header>
      <CharacterCatalog />
    </main>
  );
}
