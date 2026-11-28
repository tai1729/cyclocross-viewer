import { MAX_ALL_COMPARISON_RIDERS } from "@/hooks/useComparisonRiders";
import type { Rider } from "@/lib/types";

/** 全員比較で、注目選手から最終順位が何名以内なら色付きで描くか。 */
export const ALL_MODE_NEARBY_RANGE = 2;

/**
 * 全員比較かつ選手が多いとき、細い灰色の線で描く選手（注目選手・指名・前後 2 名以内以外）。
 */
export function getBackgroundRiderIds(
  riders: Rider[],
  primaryRiderId: string,
  fixedRiderIds: readonly string[],
  isAllMode: boolean,
): string[] {
  if (!isAllMode || riders.length <= MAX_ALL_COMPARISON_RIDERS) return [];
  const sorted = [...riders].sort((a, b) => a.finalPosition - b.finalPosition);
  const primaryIndex = sorted.findIndex((rider) => rider.riderId === primaryRiderId);
  if (primaryIndex === -1) return [];
  const fixed = new Set(fixedRiderIds);
  return sorted
    .filter(
      (rider, index) =>
        rider.riderId !== primaryRiderId &&
        !fixed.has(rider.riderId) &&
        Math.abs(index - primaryIndex) > ALL_MODE_NEARBY_RANGE,
    )
    .map((rider) => rider.riderId);
}
