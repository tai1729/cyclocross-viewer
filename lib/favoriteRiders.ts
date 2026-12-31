import { useSyncExternalStore } from "react";
import { browserStorage } from "@/lib/raceViewStorage";

export interface FavoriteRider {
  riderId: string;
  name: string;
}

export const MAX_FAVORITE_RIDERS = 10;
export const FAVORITE_RIDERS_KEY = "ajocc:favorite-riders";
const CHANGE_EVENT = "ajocc:favorite-riders-change";
const EMPTY: readonly FavoriteRider[] = [];

export function parseFavoriteRiders(raw: string | null): readonly FavoriteRider[] {
  try {
    const value: unknown = JSON.parse(raw ?? "[]");
    if (!Array.isArray(value)) return EMPTY;
    return value
      .filter(
        (item): item is FavoriteRider =>
          typeof item === "object" &&
          item !== null &&
          typeof item.riderId === "string" &&
          item.riderId !== "" &&
          typeof item.name === "string",
      )
      .map(({ riderId, name }) => ({ riderId, name }))
      .slice(0, MAX_FAVORITE_RIDERS);
  } catch {
    return EMPTY;
  }
}

/** 登録済みなら外し、なければ加える。上限に達しているときは null。 */
export function toggleFavoriteRider(
  current: readonly FavoriteRider[],
  rider: FavoriteRider,
): FavoriteRider[] | null {
  if (current.some(({ riderId }) => riderId === rider.riderId)) {
    return current.filter(({ riderId }) => riderId !== rider.riderId);
  }
  return current.length >= MAX_FAVORITE_RIDERS ? null : [...current, rider];
}

let cachedRaw: string | null = null;
let cached: readonly FavoriteRider[] = EMPTY;

function snapshot(): readonly FavoriteRider[] {
  let raw: string | null = null;
  try {
    raw = browserStorage("localStorage")?.getItem(FAVORITE_RIDERS_KEY) ?? null;
  } catch {
    // 読めない環境ではお気に入りなしとして扱う。
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parseFavoriteRiders(raw);
  }
  return cached;
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useFavoriteRiders(): readonly FavoriteRider[] {
  return useSyncExternalStore(subscribe, snapshot, () => EMPTY);
}

/** 保存できたかを返す。 */
export function saveFavoriteToggle(rider: FavoriteRider): "saved" | "full" | "unavailable" {
  const next = toggleFavoriteRider(snapshot(), rider);
  if (!next) return "full";
  try {
    const storage = browserStorage("localStorage");
    if (!storage) return "unavailable";
    storage.setItem(FAVORITE_RIDERS_KEY, JSON.stringify(next));
  } catch {
    return "unavailable";
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
  return "saved";
}
