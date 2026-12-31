"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import {
  mobileRaceTabId,
  mobileRaceTabPanelId,
  type MobileRaceTab,
} from "@/lib/mobileRaceTabs";
import {
  classifyTouchMove,
  getAdjacentTab,
  shouldChangeTab,
  startsAtScreenEdge,
} from "@/lib/tabSwipe";

const PANEL_GAP = 48;
const SETTLE_MS = 240;

interface Gesture {
  x: number;
  y: number;
  time: number;
  onChart: boolean;
  swiping: boolean;
  deltaX: number;
  /** 直近の動き。離した瞬間の速さを出す。 */
  samples: { x: number; time: number }[];
}

interface SwipeTabPanelsProps {
  activeTab: MobileRaceTab;
  /** 移った先のスクロール位置 */
  getScrollTop: (tab: MobileRaceTab) => number;
  onSwipe: (tab: MobileRaceTab, scrollTop: number) => void;
  renderPanel: (tab: MobileRaceTab) => ReactNode;
}

/** 選択メニューやダイアログなど、ページの上に重ねて開いた部品か。 */
function isInOverlay(target: Element): boolean {
  return target.closest('[role="dialog"], [role="listbox"], [data-base-ui-portal]') !== null;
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

/** 指について動き、隣のタブが横から入ってくるパネル。 */
export function SwipeTabPanels(props: SwipeTabPanelsProps) {
  const { activeTab, renderPanel } = props;
  const shellRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const propsRef = useRef(props);
  const [preview, setPreview] = useState<{ tab: MobileRaceTab; side: -1 | 1 } | null>(null);
  const [swipedTab, setSwipedTab] = useState<MobileRaceTab | null>(null);

  useLayoutEffect(() => {
    propsRef.current = props;
  });

  // 隣のパネルを、移り終えたあとと同じ高さに置く。
  useLayoutEffect(() => {
    const element = previewRef.current;
    const shell = shellRef.current;
    if (!preview || !element || !shell) return;
    const top = window.scrollY - propsRef.current.getScrollTop(preview.tab);
    element.style.top = `${top}px`;
    shell.style.minHeight = `${top + element.offsetHeight}px`;
    return () => {
      element.style.top = "";
      shell.style.minHeight = "";
    };
  }, [preview]);

  useEffect(() => {
    const shell = shellRef.current;
    const track = trackRef.current;
    if (!shell || !track) return;
    let gesture: Gesture | null = null;
    let previewTab: MobileRaceTab | null = null;
    let settling = false;
    let disposed = false;

    const move = (offset: number) => {
      track.style.transform = offset === 0 ? "" : `translate3d(${offset}px, 0, 0)`;
    };
    const showPreview = (tab: MobileRaceTab | null, side: -1 | 1) => {
      if (tab === previewTab) return;
      previewTab = tab;
      flushSync(() => setPreview(tab ? { tab, side } : null));
    };
    const settle = async (from: number, to: number) => {
      move(to);
      if (from === to || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const animation = track.animate(
        [
          { transform: `translate3d(${from}px, 0, 0)` },
          { transform: `translate3d(${to}px, 0, 0)` },
        ],
        { duration: SETTLE_MS, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
      );
      await animation.finished.catch(() => undefined);
    };
    const finish = async (current: Gesture, cancelled: boolean) => {
      const { deltaX, samples } = current;
      const last = samples[samples.length - 1];
      const elapsed = last.time - samples[0].time;
      const velocity = elapsed > 0 ? (last.x - samples[0].x) / elapsed : 0;
      const width = track.offsetWidth;
      const next = previewTab;
      const changes = !cancelled && next !== null && shouldChangeTab(deltaX, velocity, width, current.onChart);
      settling = true;
      await settle(
        next ? deltaX : deltaX / 4,
        changes ? Math.sign(deltaX) * (width + PANEL_GAP) : 0,
      );
      settling = false;
      previewTab = null;
      if (disposed) return;
      const scrollTop = changes ? propsRef.current.getScrollTop(next) : 0;
      flushSync(() => {
        setPreview(null);
        if (changes) {
          setSwipedTab(next);
          propsRef.current.onSwipe(next, scrollTop);
        }
      });
      move(0);
    };

    const onStart = (event: TouchEvent) => {
      const { target, touches } = event;
      if (gesture?.swiping) {
        const current = gesture;
        gesture = null;
        void finish(current, true);
        return;
      }
      gesture = null;
      if (settling || touches.length !== 1 || !(target instanceof Element)) return;
      // 拡大表示中の横移動は、画面を動かす操作
      if ((window.visualViewport?.scale ?? 1) > 1.01) return;
      const { clientX: x, clientY: y } = touches[0];
      if (startsAtScreenEdge(x, window.innerWidth)) return;
      if (isInOverlay(target) || ownsHorizontalTouch(target, document.body)) return;
      gesture = {
        x,
        y,
        time: event.timeStamp,
        onChart: target.closest("[data-chart-plot]") !== null,
        swiping: false,
        deltaX: 0,
        samples: [{ x, time: event.timeStamp }],
      };
    };
    const onMove = (event: TouchEvent) => {
      if (!gesture) return;
      const { clientX: x, clientY: y } = event.touches[0];
      if (!gesture.swiping) {
        const kind = classifyTouchMove({
          deltaX: x - gesture.x,
          deltaY: y - gesture.y,
          elapsedMs: event.timeStamp - gesture.time,
          onChart: gesture.onChart,
        });
        if (kind === "undecided") {
          // 判定の途中で縦スクロールに取られないようにする。値の表示はそのまま動く
          if (
            gesture.onChart &&
            event.cancelable &&
            Math.abs(x - gesture.x) > Math.abs(y - gesture.y)
          ) {
            event.preventDefault();
          }
          return;
        }
        // 縦スクロールが始まっていれば、ブラウザに任せる
        if (kind === "other" || !event.cancelable) {
          gesture = null;
          return;
        }
        gesture.swiping = true;
        // 判定に使った分だけ画面が急に動かないよう、ここを起点にする
        if (gesture.onChart) gesture.x = x;
      }
      event.preventDefault();
      event.stopPropagation();
      const deltaX = x - gesture.x;
      gesture.deltaX = deltaX;
      gesture.samples = [
        ...gesture.samples.filter(({ time }) => event.timeStamp - time < 100),
        { x, time: event.timeStamp },
      ];
      if (deltaX !== 0) {
        showPreview(
          getAdjacentTab(propsRef.current.activeTab, deltaX),
          deltaX < 0 ? 1 : -1,
        );
      }
      // 隣がない端では、少しだけ動いて戻る
      move(previewTab ? deltaX : deltaX / 4);
    };
    const onEnd = (event: TouchEvent) => {
      const current = gesture;
      gesture = null;
      if (!current?.swiping) return;
      // 止めてから離したときは、払った速さを残さない
      current.samples = [
        ...current.samples.filter(({ time }) => event.timeStamp - time < 100),
        { x: current.x + current.deltaX, time: event.timeStamp },
      ];
      void finish(current, event.type === "touchcancel");
    };

    // 中身の外（大会名・下部タブ・ページ下のリンク）からも横送りできるよう、画面全体で受ける。
    // 横送りの間だけ縦スクロールを止めるため、touchmove は passive にしない。
    document.addEventListener("touchstart", onStart, { passive: true });
    document.addEventListener("touchmove", onMove, { passive: false, capture: true });
    document.addEventListener("touchend", onEnd);
    document.addEventListener("touchcancel", onEnd);
    return () => {
      disposed = true;
      document.removeEventListener("touchstart", onStart);
      document.removeEventListener("touchmove", onMove, { capture: true });
      document.removeEventListener("touchend", onEnd);
      document.removeEventListener("touchcancel", onEnd);
    };
  }, []);

  const neighbor = preview && preview.tab !== activeTab ? preview : null;
  const tabs = neighbor ? [activeTab, neighbor.tab] : [activeTab];

  return (
    <div
      ref={shellRef}
      data-mobile-panels
      className="-mx-4 min-w-0 overflow-x-clip px-4 sm:-mx-6 sm:px-6"
    >
      <div ref={trackRef} className="relative min-w-0">
        {tabs.map((tab) => {
          const isPreview = tab !== activeTab;
          return (
            <div
              key={tab}
              ref={isPreview ? previewRef : undefined}
              role="tabpanel"
              id={mobileRaceTabPanelId(tab)}
              aria-labelledby={mobileRaceTabId(tab)}
              aria-hidden={isPreview || undefined}
              inert={isPreview}
              style={
                isPreview && neighbor
                  ? { left: `calc(${neighbor.side * 100}% + ${neighbor.side * PANEL_GAP}px)` }
                  : undefined
              }
              className={
                isPreview
                  ? "absolute w-full min-w-0"
                  : tab === swipedTab
                    ? "min-w-0"
                    : "min-w-0 animate-in fade-in duration-150 motion-reduce:animate-none"
              }
            >
              {renderPanel(tab)}
            </div>
          );
        })}
      </div>
    </div>
  );
}
