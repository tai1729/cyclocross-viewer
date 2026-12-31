import { MOBILE_RACE_TABS, type MobileRaceTab } from "./mobileRaceTabs";

/** 縦横どちらの操作かを決めるまでに必要な移動量。 */
const SLOP = 6;
/** 画面の端は、ブラウザの「戻る・進む」に譲る。 */
const EDGE_WIDTH = 24;
/** グラフを押さえてから動かしたときは、値をなぞる操作とみなす。 */
const CHART_HOLD_MS = 150;
const COMMIT_RATIO = 0.25;
const FLICK_VELOCITY = 0.2;
const FLICK_DISTANCE = 30;

/** 左へ動かすと次、右へ動かすと前のタブ。両端では反対側へ回らない。 */
export function getAdjacentTab(current: MobileRaceTab, deltaX: number): MobileRaceTab | null {
  const index = MOBILE_RACE_TABS.findIndex((tab) => tab.id === current);
  return MOBILE_RACE_TABS[index + (deltaX < 0 ? 1 : -1)]?.id ?? null;
}

export function startsAtScreenEdge(startX: number, viewportWidth: number): boolean {
  return startX < EDGE_WIDTH || startX > viewportWidth - EDGE_WIDTH;
}

/** 動き始めの指を、画面の横送り・それ以外・まだ不明に分ける。 */
export function classifyTouchMove({
  deltaX,
  deltaY,
  elapsedMs,
  onChart,
}: {
  deltaX: number;
  deltaY: number;
  elapsedMs: number;
  onChart: boolean;
}): "swipe" | "other" | "undecided" {
  if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < SLOP) return "undecided";
  if (Math.abs(deltaX) <= Math.abs(deltaY)) return "other";
  return onChart && elapsedMs > CHART_HOLD_MS ? "other" : "swipe";
}

/** 指を離したときに隣へ移るか。`velocity` は px/ms で、右向きが正。 */
export function shouldChangeTab(deltaX: number, velocity: number, width: number): boolean {
  const direction = Math.sign(deltaX);
  // 戻す向きに払ったら取り消し
  if (velocity * direction < -FLICK_VELOCITY) return false;
  if (Math.abs(deltaX) > width * COMMIT_RATIO) return true;
  return Math.abs(deltaX) > FLICK_DISTANCE && velocity * direction > FLICK_VELOCITY;
}

/**
 * 移った先のスクロール位置。大会名が見えている間は同じ位置のまま動かし、
 * 固定ヘッダーの下まで進んでいれば、移った先で前に見ていた位置へ合わせる。
 */
export function getSwipeScrollTop(
  scrollY: number,
  panelTop: number,
  saved: number | undefined,
): number {
  return scrollY < panelTop ? scrollY : Math.max(panelTop, saved ?? panelTop);
}
