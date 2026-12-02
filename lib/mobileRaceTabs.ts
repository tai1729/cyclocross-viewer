export type MobileRaceTab = "results" | "graph" | "summary";

export const MOBILE_RACE_TABS: readonly {
  id: MobileRaceTab;
  label: "結果" | "グラフ" | "まとめ";
}[] = [
  { id: "results", label: "結果" },
  { id: "summary", label: "まとめ" },
  { id: "graph", label: "グラフ" },
];

/** 共有リンクで選手が指定されていなければ、まず自分を選べる結果タブから始める（MOBILE-FLOW-1） */
export function getInitialMobileRaceTab(hasRiderInUrl: boolean): MobileRaceTab {
  return hasRiderInUrl ? "graph" : "results";
}

export function mobileRaceTabPanelId(tab: MobileRaceTab): string {
  return `race-panel-${tab}`;
}

export function mobileRaceTabId(tab: MobileRaceTab): string {
  return `race-tab-${tab}`;
}
