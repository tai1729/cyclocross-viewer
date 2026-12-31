"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { MAX_FAVORITE_RIDERS, saveFavoriteToggle, useFavoriteRiders } from "@/lib/favoriteRiders";
import { cn } from "@/lib/utils";

export function FavoriteButton({ riderId, name }: { riderId: string; name: string }) {
  const isFavorite = useFavoriteRiders().some((rider) => rider.riderId === riderId);
  const [message, setMessage] = useState("");

  return (
    <span className="inline-flex min-w-0 flex-wrap items-center gap-x-2">
      <button
        type="button"
        data-favorite-button
        aria-pressed={isFavorite}
        onClick={() => {
          const result = saveFavoriteToggle({ riderId, name });
          setMessage(
            result === "full"
              ? `お気に入りは${MAX_FAVORITE_RIDERS}名までです`
              : result === "unavailable"
                ? "この環境では保存できません"
                : "",
          );
        }}
        className="inline-flex min-h-11 items-center gap-1 rounded-sm text-xs font-semibold text-foreground outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Star aria-hidden="true" className={cn("size-4 text-flag", isFavorite && "fill-current")} />
        {isFavorite ? "お気に入り登録済み" : "お気に入りに追加"}
      </button>
      <span role="status" className="text-xs text-muted-foreground">{message}</span>
    </span>
  );
}
