"use client";

import Link from "next/link";
import { Star } from "lucide-react";
import { useFavoriteRiders } from "@/lib/favoriteRiders";

export function FavoriteRiderList() {
  const favorites = useFavoriteRiders();
  if (favorites.length === 0) return null;
  return (
    <nav aria-label="お気に入りの選手" className="flex min-w-0 flex-wrap items-center gap-2">
      <Star aria-hidden="true" className="size-4 fill-current text-flag" />
      {favorites.map((rider) => (
        <Link
          key={rider.riderId}
          href={`/rider/${encodeURIComponent(rider.riderId)}`}
          className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-3 text-xs font-semibold outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {rider.name}
        </Link>
      ))}
    </nav>
  );
}
