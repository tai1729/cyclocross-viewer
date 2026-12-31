import { getMeasuredLapRows } from "@/lib/dataTransform";
import type { Rider } from "@/lib/types";

const MIN_LAPS = 3;
const MIN_RANKED_RIDERS = 5;

export interface PaceStability {
  /** 変動係数（%）。小さいほどラップがそろっている */
  variationPercent: number;
  /** 後半の平均 − 前半の平均（秒）。正なら後半が遅い */
  secondHalfChangeSec: number;
  lapCount: number;
  rank: number | null;
  rankedRiders: number;
}

const average = (values: readonly number[]) =>
  values.reduce((total, value) => total + value, 0) / values.length;

function measure(rider: Rider) {
  if (rider.dataQuality !== "ok") return null;
  // 1周目はスタートの混雑や距離の違いを含むため除く。
  const laps = getMeasuredLapRows(rider)
    .filter(({ lapNumber }) => lapNumber > 1)
    .map(({ lapTimeSec }) => lapTimeSec);
  if (laps.length < MIN_LAPS) return null;
  const mean = average(laps);
  const deviation = Math.sqrt(average(laps.map((lap) => (lap - mean) ** 2)));
  const half = Math.floor(laps.length / 2);
  return {
    variationPercent: (deviation / mean) * 100,
    secondHalfChangeSec: average(laps.slice(-half)) - average(laps.slice(0, half)),
    lapCount: laps.length,
  };
}

export function getPaceStability(rider: Rider, riders: readonly Rider[]): PaceStability | null {
  const own = measure(rider);
  if (!own) return null;
  const variations = riders.flatMap((other) => measure(other)?.variationPercent ?? []);
  return {
    ...own,
    rank:
      variations.length >= MIN_RANKED_RIDERS
        ? 1 + variations.filter((value) => value < own.variationPercent).length
        : null,
    rankedRiders: variations.length,
  };
}
