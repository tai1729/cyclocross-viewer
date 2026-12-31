"use client";

import { useId } from "react";
import type { ComparisonMode } from "@/hooks/useComparisonRiders";
import { getComparisonRangeOptions, getOffBarModeLabel } from "@/lib/comparisonRange";
import { cn } from "@/lib/utils";

interface ComparisonRangeBarProps {
  mode: ComparisonMode;
  displayedCount: number;
  pinnedCount: number;
  totalCount?: number;
  onChange: (mode: ComparisonMode) => void;
}

export function ComparisonRangeBar({
  mode,
  displayedCount,
  pinnedCount,
  totalCount = displayedCount,
  onChange,
}: ComparisonRangeBarProps) {
  const hintId = useId();
  const options = getComparisonRangeOptions(mode, pinnedCount);
  const offBarLabel = getOffBarModeLabel(mode);

  return (
    <div data-comparison-range className="flex min-w-0 flex-col gap-1">
      <div className="flex flex-wrap items-baseline gap-x-2 text-xs">
        <span className="font-semibold text-muted-foreground">比較する選手</span>
        {pinnedCount === 0 && mode !== "pinned" ? (
          <span id={hintId} className="text-[11px] text-muted-foreground">
            指名は結果表の「＋比較」から
          </span>
        ) : null}
        <span className="ml-auto text-muted-foreground tabular-nums">
          {offBarLabel ? `${offBarLabel}・` : ""}現在{displayedCount}名
          {mode === "all" && displayedCount < totalCount
            ? `（周回記録のない${totalCount - displayedCount}名を除く）`
            : typeof mode === "number" && displayedCount < mode * 2 + 1
              ? "（順位が近い選手のみ）"
              : ""}
        </span>
      </div>
      <div role="group" aria-label="比較する選手" className="flex min-w-0 gap-1">
        {options.map((option) => (
          <button
            key={String(option.mode)}
            type="button"
            aria-pressed={option.selected}
            disabled={option.disabled}
            aria-describedby={option.mode === "pinned" && option.disabled ? hintId : undefined}
            onClick={() => {
              if (!option.selected) onChange(option.mode);
            }}
            className={cn(
              "min-h-11 min-w-0 flex-1 rounded-full border px-1 text-xs font-bold whitespace-nowrap tabular-nums outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-45 lg:min-h-8 pointer-coarse:lg:min-h-11",
              option.selected
                ? "border-ink bg-ink text-white"
                : "border-border bg-card text-foreground hover:bg-muted active:bg-muted",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
