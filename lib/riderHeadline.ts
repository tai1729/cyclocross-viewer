import {
  formatGapSec,
  formatSecToClock,
  getLapStatistics,
  getMeasuredLapRows,
  type RiderSummary,
} from "@/lib/dataTransform";
import type { Rider } from "@/lib/types";

export type RiderRankHeadline =
  | {
      kind: "ranked";
      total: number;
      positionLabel: string;
      lapDeficit: number | null;
    }
  | { kind: "dnf" }
  | { kind: "unavailable" };

export interface HeadlineStat {
  label: string;
  value: string;
  detail: string;
}

const MISSING = { value: "—", detail: "記録なし" };

export function getRiderRankHeadline(
  summary: RiderSummary | null,
  rider: Rider,
): RiderRankHeadline {
  const result = summary?.result;
  if (result?.kind === "dnf" || (!result && rider.status === "dnf")) {
    return { kind: "dnf" };
  }
  if (!summary || !result || result.kind === "unavailable") {
    return { kind: "unavailable" };
  }
  return {
    kind: "ranked",
    total: summary.totalRiders,
    positionLabel: summary.officialPositionLabel ?? `${result.position}位`,
    lapDeficit: result.kind === "lapped" ? result.lapDeficit : null,
  };
}

function gapStat(summary: RiderSummary | null, rider: Rider): HeadlineStat {
  const result = summary?.result;
  if (result?.kind === "dnf" || (!result && rider.status === "dnf")) {
    const gap =
      result?.kind === "dnf" ? result.gapToLeaderAtCheckpointSec : null;
    return gap === null
      ? { label: "離脱時点の差", ...MISSING }
      : { label: "離脱時点の差", value: formatGapSec(gap), detail: "離脱時点" };
  }
  if (!result || result.kind === "unavailable") {
    return { label: "トップ差", ...MISSING };
  }
  if (result.kind === "lapped") {
    return { label: "トップ差", value: `-${result.lapDeficit}周`, detail: "周回遅れ" };
  }
  return {
    label: "トップ差",
    value: result.position === 1 ? "—" : formatGapSec(result.gapToLeaderSec),
    detail: "最終周",
  };
}

export function getRiderHeadlineStats(
  summary: RiderSummary | null,
  rider: Rider,
): HeadlineStat[] {
  const statistics = getLapStatistics(rider);
  const measuredLapCount = getMeasuredLapRows(rider).length;
  return [
    gapStat(summary, rider),
    statistics.fastestLap
      ? {
          label: "最速ラップ",
          value: formatSecToClock(statistics.fastestLap.lapTimeSec),
          detail: `${statistics.fastestLap.lapNumber}周目`,
        }
      : { label: "最速ラップ", ...MISSING },
    statistics.averageLapTimeSec !== null
      ? {
          label: "平均ラップ",
          value: formatSecToClock(statistics.averageLapTimeSec),
          detail: `実測${measuredLapCount}周`,
        }
      : { label: "平均ラップ", ...MISSING },
  ];
}
