export type RiderDiscoveryState =
  | "idle"
  | "loading"
  | "complete"
  | "partial"
  | "empty"
  | "retryable"
  | "fatal";

/** 折りたたんだ選手検索のボタンに出す短い状態。検索前は null。 */
export function getCollapsedDiscoveryStatus(
  state: RiderDiscoveryState,
  resultCount: number,
): string | null {
  switch (state) {
    case "idle":
      return null;
    case "loading":
      return "検索中…";
    case "complete":
      return `結果 ${resultCount}件`;
    case "partial":
      return `結果 ${resultCount}件（一部のデータのみ）`;
    case "empty":
      return "一致なし";
    case "retryable":
    case "fatal":
      return "検索できませんでした";
  }
}
