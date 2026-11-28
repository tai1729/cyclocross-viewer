import type { ComparisonMode } from "@/hooks/useComparisonRiders";

export interface ComparisonRangeOption {
  mode: ComparisonMode;
  label: string;
  selected: boolean;
  disabled: boolean;
}

const BAR_MODES: { mode: ComparisonMode; label: string }[] = [
  { mode: 1, label: "±1" },
  { mode: 2, label: "±2" },
  { mode: 3, label: "±3" },
  { mode: 5, label: "±5" },
  { mode: "all", label: "全員" },
  { mode: "pinned", label: "指名" },
];

export function getComparisonRangeOptions(
  mode: ComparisonMode,
  pinnedCount: number,
): ComparisonRangeOption[] {
  return BAR_MODES.map((option) => ({
    ...option,
    selected: option.mode === mode,
    disabled: option.mode === "pinned" && pinnedCount === 0 && mode !== "pinned",
  }));
}

/** ボタン列に無い比較範囲（共有リンクの ±0 / ±4）のときだけ表示用のラベルを返す。 */
export function getOffBarModeLabel(mode: ComparisonMode): string | null {
  return mode === 0 || mode === 4 ? `±${mode}` : null;
}

/** 結果表の「＋比較」。上限で追加できないときは null。外して 0 名になったら ±2 に戻す。 */
export function togglePinned(
  pinned: readonly string[],
  riderId: string,
  max: number,
): { fixed: string[]; compare: ComparisonMode } | null {
  if (pinned.includes(riderId)) {
    const fixed = pinned.filter((id) => id !== riderId);
    return { fixed, compare: fixed.length > 0 ? "pinned" : 2 };
  }
  if (pinned.length >= max) return null;
  return { fixed: [...pinned, riderId], compare: "pinned" };
}
