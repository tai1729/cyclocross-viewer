"use client";

import { Star } from "lucide-react";
import { useRiderLookup } from "@/hooks/useRiderLookup";
import { useFavoriteRiders } from "@/lib/favoriteRiders";

interface FavoritesInMeetProps {
  meetId: string;
  selectedRiderId: string | null;
  onSelect: (riderId: string, categoryId: string) => void;
}

/** この大会に出ているお気に入り選手。勝手には切り替えず、押したときだけ開く。 */
export function FavoritesInMeet({ meetId, selectedRiderId, onSelect }: FavoritesInMeetProps) {
  const favorites = useFavoriteRiders();
  const { riders } = useRiderLookup(favorites.map(({ riderId }) => riderId));
  const entries = riders.flatMap((rider) =>
    rider.appearances
      .filter((appearance) => appearance.meetId === meetId)
      .map((appearance) => ({ rider, appearance })),
  );
  return entries.map(({ rider, appearance }) => (
    <button
      key={`${rider.riderId}-${appearance.categoryId}`}
      type="button"
      data-favorite-in-meet
      aria-current={rider.riderId === selectedRiderId ? "true" : undefined}
      onClick={() => onSelect(rider.riderId, appearance.categoryId)}
      className="inline-flex min-h-11 min-w-0 items-center gap-1 rounded-full border border-border bg-card px-3 text-xs font-semibold outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Star aria-hidden="true" className="size-3.5 shrink-0 fill-current text-flag" />
      <span className="min-w-0 break-words">{rider.name}（{appearance.categoryName}）</span>
    </button>
  ));
}
