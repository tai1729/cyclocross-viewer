import { useRef, type TouchEvent } from "react";
import type { MobileRaceTab } from "@/lib/mobileRaceTabs";
import { getSwipedTab } from "@/lib/tabSwipe";

interface SwipeStart {
  x: number;
  y: number;
  time: number;
  onChart: boolean;
}

/** 入力欄と、横にスクロールできる表の中では、その操作を優先する。 */
function ownsHorizontalTouch(target: Element, boundary: Element): boolean {
  if (target.closest("input, select, textarea")) return true;
  for (let node: Element | null = target; node && node !== boundary; node = node.parentElement) {
    if (
      node.scrollWidth > node.clientWidth + 1 &&
      /auto|scroll/.test(getComputedStyle(node).overflowX)
    ) {
      return true;
    }
  }
  return false;
}

/** スマホの大会ページで、左右のスワイプを下部タブの切り替えにする。 */
export function useTabSwipe(
  activeTab: MobileRaceTab,
  onChange: (tab: MobileRaceTab) => void,
) {
  const startRef = useRef<SwipeStart | null>(null);

  return {
    onTouchStart(event: TouchEvent<HTMLElement>) {
      startRef.current = null;
      const { target, currentTarget, touches } = event;
      if (touches.length !== 1 || !(target instanceof Element)) return;
      // 選択メニューなど、画面の外に描いた部品からのイベントは対象外
      if (!currentTarget.contains(target)) return;
      // 拡大表示中の横移動は、画面を動かす操作
      if ((window.visualViewport?.scale ?? 1) > 1.01) return;
      if (ownsHorizontalTouch(target, currentTarget)) return;
      startRef.current = {
        x: touches[0].clientX,
        y: touches[0].clientY,
        time: event.timeStamp,
        onChart: target.closest("[data-chart-plot]") !== null,
      };
    },
    onTouchEnd(event: TouchEvent<HTMLElement>) {
      const start = startRef.current;
      startRef.current = null;
      const touch = event.changedTouches[0];
      if (!start || !touch) return;
      const nextTab = getSwipedTab(activeTab, {
        startX: start.x,
        deltaX: touch.clientX - start.x,
        deltaY: touch.clientY - start.y,
        durationMs: event.timeStamp - start.time,
        viewportWidth: window.innerWidth,
        onChart: start.onChart,
      });
      if (nextTab) onChange(nextTab);
    },
    onTouchCancel() {
      startRef.current = null;
    },
  };
}
