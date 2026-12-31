import {
  fetchRiderDiscoveryIndex,
  fetchRiderIndexManifest,
  fetchRiderIndexSeason,
} from "./dataSource";
import {
  isRiderDiscoveryIndex,
  isRiderIndexManifest,
  isRiderIndexSeasonFile,
  mergeRiderDiscoveryIndexes,
  RIDER_DISCOVERY_CACHE_TTL_MS,
  type RiderDiscoveryIndex,
} from "./riderDiscovery";

export interface CompletedIndexCache {
  expiresAt: number;
  index: RiderDiscoveryIndex;
  scannedSources: number;
  failedSources: number;
  totalSources: number;
}

let completedIndexCache: CompletedIndexCache | null = null;

export function resetRiderDiscoveryCache(): void {
  completedIndexCache = null;
}

export function getCachedIndex(): CompletedIndexCache | null {
  if (!completedIndexCache) return null;
  if (completedIndexCache.expiresAt <= Date.now()) {
    completedIndexCache = null;
    return null;
  }
  return completedIndexCache;
}

export function cacheIndex(index: RiderDiscoveryIndex, counts?: Omit<CompletedIndexCache, "expiresAt" | "index">): void {
  completedIndexCache = {
    expiresAt: Date.now() + RIDER_DISCOVERY_CACHE_TTL_MS,
    index,
    scannedSources: counts?.scannedSources ?? index.scannedSources ?? index.riders.length,
    failedSources: counts?.failedSources ?? index.failedSources ?? 0,
    totalSources: counts?.totalSources ?? index.totalSources ?? index.riders.length,
  };
}

/** シーズンごとの索引を全部読んで1つにまとめる。1つでも読めなければ使わない。 */
async function loadSeasonSplitIndex(signal: AbortSignal): Promise<RiderDiscoveryIndex> {
  const manifest = await fetchRiderIndexManifest(signal);
  if (!isRiderIndexManifest(manifest)) throw new Error("invalid-rider-index-manifest");
  const seasons = await Promise.all(manifest.seasons.map((season) => fetchRiderIndexSeason(season, signal)));
  if (!seasons.every(isRiderIndexSeasonFile)) throw new Error("invalid-rider-index-season");
  const index = mergeRiderDiscoveryIndexes(seasons);
  if (!isRiderDiscoveryIndex(index)) throw new Error("invalid-merged-rider-index");
  return index;
}

/** 選手検索と選手ページで同じ索引を使う。 */
export async function loadGeneratedIndex(signal: AbortSignal): Promise<RiderDiscoveryIndex> {
  try {
    return await loadSeasonSplitIndex(signal);
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw error;
    const rawIndex = await fetchRiderDiscoveryIndex(signal);
    if (!isRiderDiscoveryIndex(rawIndex)) throw new Error("invalid-rider-index");
    return rawIndex;
  }
}
