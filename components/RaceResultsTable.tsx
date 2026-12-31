"use client";

import { splitOfficialPositionLabel } from "@/lib/officialPositionLabel";
import { useMemo, useState } from "react";
import { Check } from "lucide-react";
import type { RaceResult, Rider } from "@/lib/types";
import {
  formatGapSec,
  formatSecToClock,
  getRiderResult,
  getRiderRankPercent,
  type RiderResult,
} from "@/lib/dataTransform";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { normalizeSearchText } from "@/lib/search";

interface RaceResultsTableProps {
  race: RaceResult;
  selectedRiderId: string | null;
  onSelect: (riderId: string) => void;
  embedded?: boolean;
  comparisonRiderIds?: readonly string[];
  density?: "default" | "compact";
  pinnedRiderIds?: readonly string[];
  onTogglePinned?: (riderId: string) => void;
  maxPinned?: number;
  pinnableRiderIds?: readonly string[];
  /** 範囲比較で自動的に選ばれた選手に札を付けるか */
  showComparedTag?: boolean;
}

function positionLabel(rider: Rider, result: RiderResult | null): string {
  if (rider.status === "annotated-rank") {
    if (!rider.officialPositionLabel) return "—";
    return splitOfficialPositionLabel(rider.officialPositionLabel).position ?? "—";
  }
  return result?.kind === "finished" || result?.kind === "lapped"
    ? String(result.position)
    : "—";
}

function positionPercentLabel(
  race: RaceResult,
  rider: Rider,
  result: RiderResult | null,
): string | null {
  if (positionLabel(rider, result) === "—") return null;
  const rankPercent = getRiderRankPercent(race, rider);
  return rankPercent === null ? null : `${rankPercent}%`;
}

function resultLabel(result: RiderResult | null): string {
  if (!result) return "確認不可";

  switch (result.kind) {
    case "finished":
      return result.position === 1
        ? formatSecToClock(result.totalTimeSec)
        : formatGapSec(result.gapToLeaderSec);
    case "lapped":
      return `-${result.lapDeficit}周`;
    case "dnf":
      return result.completedLapNumber === null
        ? "周回記録なし"
        : `${result.completedLapNumber}周目まで`;
    case "unavailable":
      return result.reason === "no-checkpoints" ? "周回記録なし" : "確認不可";
  }
}

function statusLabel(rider: Rider, result: RiderResult | null): string {
  if (rider.status === "annotated-rank") {
    if (!rider.officialPositionLabel) return "順位確認不可";
    const { note } = splitOfficialPositionLabel(rider.officialPositionLabel);
    return note ?? rider.officialPositionLabel;
  }
  if (result?.kind === "dnf") {
    return result.finalCheckpointRank === null
      ? "DNF"
      : `DNF・最終通過${result.finalCheckpointRank}位`;
  }
  if (result?.kind === "unavailable" && result.reason === "data-quality") {
    return "データ異常";
  }
  return rider.status === "finished" ? "完走" : "DNF";
}

export function matchesRiderSearch(rider: Rider, query: string): boolean {
  const normalizedQuery = normalizeSearchText(query);
  return normalizedQuery.length === 0 ||
    normalizeSearchText(rider.name).includes(normalizedQuery) ||
    normalizeSearchText(rider.riderId).includes(normalizedQuery);
}

export function RaceResultsTable({
  race,
  selectedRiderId,
  onSelect,
  embedded = false,
  comparisonRiderIds = [],
  density = "default",
  pinnedRiderIds = [],
  onTogglePinned,
  maxPinned = 4,
  pinnableRiderIds,
  showComparedTag = true,
}: RaceResultsTableProps) {
  const [filterText, setFilterText] = useState("");
  const resultRows = useMemo(
    () =>
      [...race.riders]
        .sort((a, b) => a.finalPosition - b.finalPosition)
        .map((rider) => ({
          rider,
          result: getRiderResult(race, rider.riderId),
        })),
    [race],
  );
  const visibleRows = useMemo(
    () => resultRows.filter(({ rider }) => matchesRiderSearch(rider, filterText)),
    [filterText, resultRows],
  );

  const content = (
    <>
      <CardHeader>
        <CardTitle>リザルト</CardTitle>
        <CardDescription>
          周回データに基づく表示です。選手名を選ぶと周回分析へ進みます。
        </CardDescription>
        <div className="mt-2 flex min-w-0 flex-col gap-1.5">
          <label htmlFor={`results-rider-filter-${race.raceId}`} className="text-sm font-medium text-foreground">
            <span className="max-[374px]:sr-only">結果表を</span>名前・AJOCCコードで絞り込む
          </label>
          <input
            id={`results-rider-filter-${race.raceId}`}
            data-results-rider-filter
            type="search"
            value={filterText}
            onChange={(event) => setFilterText(event.target.value)}
            placeholder="選手名またはAJOCCコード"
            className="min-h-11 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
          {filterText.trim() ? (
            <p className="text-xs text-muted-foreground" aria-live="polite">
              {visibleRows.length}名を表示中 / 全{resultRows.length}名
            </p>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="px-0">
        {resultRows.length > 0 && visibleRows.length > 0 ? (
          <div className="border-y border-border">
            <table className="w-full table-fixed border-collapse text-left text-sm">
              <caption className="sr-only">
                {race.category}の順位、順位%、選手、結果、ステータス
              </caption>
              {density === "compact" ? (
                <colgroup>
                  <col className="w-[3.25rem]" />
                  <col className="w-[3.25rem]" />
                  <col />
                  <col className="w-[4.5rem]" />
                  <col className="w-[3.5rem]" />
                </colgroup>
              ) : (
                <colgroup>
                  <col className="w-[2.75rem] sm:w-20" />
                  <col className="hidden w-[3.25rem] sm:table-column sm:w-20" />
                  <col />
                  <col className="w-[3.75rem] sm:w-28" />
                  <col className="w-[3.25rem] sm:w-36" />
                </colgroup>
              )}
              <thead className="bg-card">
                <tr className="border-b border-border text-xs text-muted-foreground">
                  <th scope="col" className={cn("py-2 text-right font-medium sm:px-3", density === "compact" ? "px-2" : "pr-2")}>
                    順位
                  </th>
                  <th scope="col" className={cn("px-1 py-2 text-right font-medium", density !== "compact" && "hidden sm:table-cell sm:px-3")}>
                    順位%
                  </th>
                  <th scope="col" className="px-1 py-2 text-left font-medium sm:px-3">
                    選手
                  </th>
                  <th scope="col" className={cn("px-1 py-2 text-right font-medium", density !== "compact" && "sm:px-3")}>
                    結果
                  </th>
                  <th scope="col" className={cn("py-2 text-left font-medium sm:px-3", density === "compact" ? "px-2" : "pr-1 pl-2")}>
                    状態
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map(({ rider, result }) => {
                  const isSelected = rider.riderId === selectedRiderId;
                  const isCompact = density === "compact";
                  const isPinned = pinnedRiderIds.includes(rider.riderId);
                  const pinLimitReached =
                    !isPinned && pinnedRiderIds.length >= maxPinned;
                  const isCompared =
                    showComparedTag &&
                    isCompact &&
                    !isSelected &&
                    !isPinned &&
                    comparisonRiderIds.includes(rider.riderId);
                  const rankPercent = positionPercentLabel(race, rider, result);

                  return (
                    <tr
                      key={rider.riderId}
                      className={cn(
                        "relative border-b border-border transition-colors last:border-b-0 hover:bg-muted active:bg-muted",
                        isSelected &&
                          (isCompact
                            ? "bg-flag-soft hover:bg-flag-soft"
                            : "bg-accent/70 hover:bg-accent/70"),
                      )}
                    >
                      <td
                        className={cn(
                          "min-w-0 break-words py-1 text-right font-mono tabular-nums text-foreground sm:px-3",
                          isCompact ? "px-2" : "pr-2",
                          isSelected &&
                            isCompact &&
                            "shadow-[inset_3px_0_0_var(--color-flag)]",
                        )}
                      >
                        {positionLabel(rider, result)}
                      </td>
                      <td className={cn("break-words px-1 py-1 text-right font-mono text-xs tabular-nums", isSelected ? "text-foreground" : "text-muted-foreground", !isCompact && "hidden sm:table-cell sm:px-3")}>
                        {rankPercent ?? "—"}
                      </td>
                      <th scope="row" className="p-0 font-normal">
                        <div
                          className="flex min-w-0 items-center"
                        >
                        <button
                          type="button"
                          aria-pressed={isSelected}
                          aria-label={isSelected ? `${rider.name} 分析中（注目選手）` : `${rider.name}を注目選手として分析する`}
                          onClick={() => onSelect(rider.riderId)}
                          className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-1.5 px-1 py-2 text-left font-medium text-foreground outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:ring-3 focus-visible:after:ring-inset focus-visible:after:ring-ring sm:px-3"
                        >
                          {isSelected ? <Check aria-hidden="true" data-icon="inline-start" /> : null}
                          <span className="min-w-0 break-words [word-break:keep-all]">
                            {rider.name}
                            {isSelected ? (
                              <span className="block text-xs font-semibold text-primary sm:ml-1 sm:inline-block">
                                分析中
                              </span>
                            ) : null}
                            {isCompared ? (
                              <span className="ml-1.5 inline-block rounded border border-accent-bar px-1 align-middle text-[10px] leading-4 font-semibold text-accent-bar">
                                前後
                              </span>
                            ) : null}
                            {!isCompact && rankPercent ? (
                              <span className="block text-[11px] font-normal whitespace-nowrap text-muted-foreground sm:hidden">
                                順位% {rankPercent}
                              </span>
                            ) : null}
                          </span>
                        </button>
                        {onTogglePinned &&
                        !isSelected &&
                        (!pinnableRiderIds ||
                          pinnableRiderIds.includes(rider.riderId)) ? (
                          <button
                            type="button"
                            aria-pressed={isPinned}
                            aria-label={
                              isPinned
                                ? `${rider.name}を比較から外す`
                                : pinLimitReached
                                  ? `比較の指名は${maxPinned}名までです`
                                  : `${rider.name}を比較に加える`
                            }
                            disabled={pinLimitReached}
                            onClick={() => onTogglePinned(rider.riderId)}
                            className={cn(
                              "relative z-10 mr-1 ml-1 inline-flex min-h-9 shrink-0 items-center justify-center rounded-md border px-1.5 max-sm:min-h-11 max-sm:min-w-9 text-[11px] font-bold whitespace-nowrap outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 pointer-coarse:min-h-11 sm:mr-2",
                              isPinned
                                ? "border-accent-bar bg-accent-bar text-white"
                                : "border-border bg-card text-muted-foreground hover:bg-muted active:bg-muted",
                            )}
                          >
                            {isPinned ? (
                              <><span className="max-sm:hidden">比較中 </span>✓</>
                            ) : pinLimitReached ? (
                              <><span className="sm:hidden">上限</span><span className="max-sm:hidden">{`上限${maxPinned}名`}</span></>
                            ) : (
                              <>＋<span className="max-sm:hidden">比較</span></>
                            )}
                          </button>
                        ) : null}
                        </div>
                      </th>
                      <td className={cn("break-words px-1 py-2 text-right font-mono text-xs tabular-nums text-foreground sm:text-sm", !isCompact && "sm:px-3", (result?.kind === "finished" || result?.kind === "lapped") && "whitespace-nowrap")}>
                        {resultLabel(result)}
                      </td>
                      <td className={cn("break-words py-2 text-left text-xs font-medium text-foreground sm:px-3", isCompact ? "px-2" : "pr-1 pl-2")}>
                        {statusLabel(rider, result)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : resultRows.length > 0 ? (
          <p className="border-y border-border px-4 py-8 text-center text-sm text-muted-foreground">
            条件に一致する選手が見つかりません。
          </p>
        ) : (
          <p className="border-y border-border px-4 py-8 text-center text-sm text-muted-foreground">
            このカテゴリーには選手データがありません。
          </p>
        )}
      </CardContent>
    </>
  );

  return embedded ? <div className="min-w-0">{content}</div> : <Card>{content}</Card>;
}
