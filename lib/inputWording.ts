export function getChartInteractionHint(coarsePointer: boolean): string {
  return coarsePointer
    ? "グラフの点をタップするか、周回セレクターで周回を固定すると、各選手の値を確認できます。"
    : "グラフの点をクリックするか、周回セレクターで周回を固定すると、各選手の値を確認できます。ホバーは一時表示です。";
}

export function getDetailToggleHint(coarsePointer: boolean): string {
  return coarsePointer ? "タップで詳細" : "クリックで詳細";
}
