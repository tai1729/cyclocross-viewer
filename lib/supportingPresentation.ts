import { getMeasuredLapRows } from "@/lib/dataTransform";
import type { Rider } from "@/lib/types";

export function getLapDetailDisclosureLabel(primaryRider: Rider): string {
  const measuredLapCount = getMeasuredLapRows(primaryRider).length;

  return measuredLapCount > 0
    ? `ラップ詳細を表示・${measuredLapCount}周・${primaryRider.name}`
    : "ラップ詳細を表示・有効な実測ラップなし";
}

export function getRaceAnalysisAdjustmentMessage(
  correctedRiderIds: readonly string[],
  riders: readonly Rider[],
): string | null {
  const correctedRiderIdSet = new Set(correctedRiderIds);
  const uniqueRiders = new Map(riders.map((rider) => [rider.riderId, rider]));
  const affectedRiderNames = [...uniqueRiders.values()]
    .filter((rider) => correctedRiderIdSet.has(rider.riderId))
    .map((rider) => rider.name);

  if (affectedRiderNames.length === 0) return null;

  return `明らかな周回記録の外れ値を自動補正しました（${affectedRiderNames.join("・")}）。順位・タイム差は補正後の周回番号で比較し、対象選手のラップタイム分析は3周目以降を使用しています。`;
}

export function getResultsDisclosureLabel(riderCount: number): string {
  return `結果表を表示・${riderCount}名`;
}
