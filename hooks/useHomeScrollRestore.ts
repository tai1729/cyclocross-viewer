import { useEffect, useRef } from "react";
import { browserStorage } from "@/lib/raceViewStorage";
import { readHomeView, writeHomeView } from "@/lib/homeViewStorage";

/** 大会を開く前のスクロール位置に、戻ったとき1回だけ合わせる。 */
export function useHomeScrollRestore(): void {
  const restoredRef = useRef(false);
  useEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;
    const storage = browserStorage("sessionStorage");
    const view = readHomeView(storage);
    if (view.scrollY === null) return;
    const { scrollY } = view;
    writeHomeView(storage, { ...view, scrollY: null });
    // ルーターが先頭へ戻す処理の後に合わせる。
    window.setTimeout(() => window.scrollTo(0, scrollY), 0);
  }, []);
}
