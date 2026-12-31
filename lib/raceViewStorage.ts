import { MOBILE_RACE_TABS, type MobileRaceTab } from "@/lib/mobileRaceTabs";

export interface StoredRaceView {
  /** 共有リンクと同じ形式のクエリ。読むときは共有リンクと同じ検証を通す */
  query: string;
  mobileTab: MobileRaceTab;
}

const keyFor = (meetId: string) => `ajocc:race-view:${meetId}`;

export function browserStorage(kind: "sessionStorage" | "localStorage"): Storage | null {
  try {
    return typeof window === "undefined" ? null : window[kind];
  } catch {
    return null;
  }
}

export function readRaceView(
  storage: Pick<Storage, "getItem"> | null,
  meetId: string,
): StoredRaceView | null {
  try {
    const value: unknown = JSON.parse(storage?.getItem(keyFor(meetId)) ?? "null");
    if (typeof value !== "object" || value === null) return null;
    const { query, mobileTab } = value as Partial<StoredRaceView>;
    if (typeof query !== "string") return null;
    const tab = MOBILE_RACE_TABS.find(({ id }) => id === mobileTab)?.id;
    return tab ? { query, mobileTab: tab } : null;
  } catch {
    return null;
  }
}

export function writeRaceView(
  storage: Pick<Storage, "setItem"> | null,
  meetId: string,
  view: StoredRaceView,
): void {
  try {
    storage?.setItem(keyFor(meetId), JSON.stringify(view));
  } catch {
    // 保存できない環境では、再読み込みで初期表示に戻るだけにする。
  }
}
