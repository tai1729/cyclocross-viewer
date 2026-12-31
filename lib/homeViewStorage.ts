import type { HomePaging } from "@/lib/homeMeetList";

/** 一覧に戻ったときに復元する表示。scrollY は大会を開いた直後の1回だけ使う。 */
export interface HomeView {
  nameQuery: string;
  paging: HomePaging | null;
  scrollY: number | null;
}

const KEY = "ajocc:home-view";
const EMPTY: HomeView = { nameQuery: "", paging: null, scrollY: null };

export function readHomeView(storage: Pick<Storage, "getItem"> | null): HomeView {
  try {
    const value: unknown = JSON.parse(storage?.getItem(KEY) ?? "null");
    if (typeof value !== "object" || value === null) return EMPTY;
    const { nameQuery, paging, scrollY } = value as Partial<HomeView>;
    return {
      nameQuery: typeof nameQuery === "string" ? nameQuery : "",
      paging:
        paging && typeof paging.key === "string" && Number.isSafeInteger(paging.count) && paging.count > 0
          ? { key: paging.key, count: paging.count }
          : null,
      scrollY: typeof scrollY === "number" && Number.isFinite(scrollY) && scrollY > 0 ? scrollY : null,
    };
  } catch {
    return EMPTY;
  }
}

export function writeHomeView(storage: Pick<Storage, "setItem"> | null, view: HomeView): void {
  try {
    storage?.setItem(KEY, JSON.stringify(view));
  } catch {
    // 保存できない環境では、戻ったときに先頭から表示するだけにする。
  }
}
