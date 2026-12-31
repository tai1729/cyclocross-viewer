import { MOBILE_RACE_TABS, type MobileRaceTab } from "./mobileRaceTabs";

export interface SwipeGesture {
  startX: number;
  deltaX: number;
  deltaY: number;
  durationMs: number;
  viewportWidth: number;
  /** グラフの上で始めたスワイプか。ゆっくりなぞる操作は値の確認に使う。 */
  onChart: boolean;
}

const MIN_DISTANCE = 60;
const MAX_DURATION_MS = 600;
const MAX_CHART_DURATION_MS = 250;
/** 画面の端は、ブラウザの「戻る・進む」に譲る。 */
const EDGE_WIDTH = 24;

/** スワイプで移る先のタブ。移らないときは null（両端では反対側へ回らない）。 */
export function getSwipedTab(
  current: MobileRaceTab,
  { startX, deltaX, deltaY, durationMs, viewportWidth, onChart }: SwipeGesture,
): MobileRaceTab | null {
  if (startX < EDGE_WIDTH || startX > viewportWidth - EDGE_WIDTH) return null;
  if (Math.abs(deltaX) < MIN_DISTANCE || Math.abs(deltaX) < Math.abs(deltaY) * 2) return null;
  if (durationMs > (onChart ? MAX_CHART_DURATION_MS : MAX_DURATION_MS)) return null;
  const index = MOBILE_RACE_TABS.findIndex((tab) => tab.id === current);
  return MOBILE_RACE_TABS[index + (deltaX < 0 ? 1 : -1)]?.id ?? null;
}
