export type MobileRaceTab = "results" | "graph" | "summary";

export const MOBILE_RACE_TABS: readonly {
  id: MobileRaceTab;
  label: "結果" | "グラフ" | "まとめ";
}[] = [
  { id: "results", label: "結果" },
  { id: "graph", label: "グラフ" },
  { id: "summary", label: "まとめ" },
];

export const INITIAL_MOBILE_RACE_TAB: MobileRaceTab = "graph";

export function mobileRaceTabPanelId(tab: MobileRaceTab): string {
  return `race-panel-${tab}`;
}

export function mobileRaceTabId(tab: MobileRaceTab): string {
  return `race-tab-${tab}`;
}
