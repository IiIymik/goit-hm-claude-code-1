import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function CharacterCardSkeleton() {
  return (
    <Card className="gap-0 py-0" aria-hidden data-testid="card-skeleton">
      <Skeleton className="aspect-square w-full rounded-none" />
      <div className="px-4 py-3">
        <Skeleton className="h-6 w-2/3" />
      </div>
    </Card>
  );
}

export function CharacterGridSkeleton({ count }: { count: number }) {
  return Array.from({ length: count }, (_, i) => (
    <li key={i}>
      <CharacterCardSkeleton />
    </li>
  ));
}
