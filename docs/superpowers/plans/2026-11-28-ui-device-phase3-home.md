# UI-DEVICE-1 Phase 3: トップページ Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** トップページを「大会一覧が主役」の構成にし、40 件ずつの表示、スマホの固定された絞り込みと折りたたんだ選手検索、PC の 2 カラムを入れる。

**Architecture:** `HomeExperience` が `MeetSelector` に選手検索（`RiderDiscovery`）をスロットとして渡し、`MeetSelector` がレイアウトを持つ。左側のまとまり（絞り込み＋選手検索）は、スマホでは `display: contents` で親の縦並びにほどき、絞り込みだけを `sticky` にする。PC では同じまとまりを `sticky` の左カラムにする。表示件数・曜日などの判断は `lib/homeMeetList.ts` の純粋関数に置く。

**Tech Stack:** Next.js 16、React 19、TypeScript、Tailwind、`node:test` + `tsx`、`renderToStaticMarkup`。

**Spec:** `docs/DESIGN.md` の UI-DEVICE-1「トップページ」と VISUAL-1「トップページ（2026-11-28 利用者が承認）」。

**ブランチ:** `feature/ui-device-phase2` の先端から `feature/ui-device-phase3` を作る。本番マージは利用者の承認後。

## Global Constraints

- `h1` の文言「AJOCCシクロクロスの大会結果をラップグラフで比較」と説明文、`HomeExperience` の構成を前提にした SEO テストを壊さない。
- 絞り込みの保存（`sessionStorage` の `ajocc:home-filter`）、シーズン変更でシリーズを解除しない既存挙動、開催日の降順を変えない。
- 表示件数は URL に保存しない。絞り込みを変えたら 40 件に戻す。選手検索の結果には上限をかけない。
- 自動でテキスト入力にフォーカスしない。操作対象は 44px 相当。状態を色だけで伝えない。
- 新しい production dependency を追加しない。改行は LF（Windows の Python は `newline=""`）。
- 完了前に `npm test`・`npx tsc --noEmit`・`npm run lint`・`npm run build` をすべて通す。

## Review Focus

1. 絞り込み後の件数がちょうど 40 件・41 件・0 件: 40 件ではボタンが出ない、41 件で「残り 1 件」、0 件で既存の「条件に一致する大会がありません。」（Task 1 のテスト）。
2. 「さらに表示」を押した後に絞り込みを変えて、また元に戻したとき: 40 件に戻っている（Task 2 のテスト: 表示件数は絞り込みのキーごとに持つ）。
3. `meetDate` が `2026-11-23` 以外の形（空文字、`2026/11/23`）: 曜日を出さず、元の文字列を表示する（Task 1 のテスト）。
4. スマホで選手検索を開いて結果が長くなったとき: 固定した絞り込みバーと重ならず、ページ全体のスクロールだけで読める（Task 3 のブラウザ確認）。
5. PC で選手検索の結果が画面より長いとき: 左カラムの中だけがスクロールし、右の一覧に重ならない（Task 3 のブラウザ確認）。

---

### Task 1: 一覧の表示件数と日付の表示（純粋関数）

**Files:**
- Create: `lib/homeMeetList.ts`
- Test: `tests/homeMeetList.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export const HOME_MEET_PAGE_SIZE = 40;
  export function getVisibleMeetCount(total: number, requested: number): { shown: number; remaining: number };
  export function formatMeetDateParts(meetDate: string): { monthDay: string; yearWeekday: string } | null; // "11/23", "2026 日"
  ```

- [ ] **Step 1: 失敗するテスト** — `getVisibleMeetCount(40, 40)` → `{shown:40, remaining:0}`、`(41, 40)` → `{40, 1}`、`(0, 40)` → `{0, 0}`、`(100, 80)` → `{80, 20}`。`formatMeetDateParts("2026-11-23")` → `{monthDay:"11/23", yearWeekday:"2026 日"}`、`("2026-11-22")` の曜日が「土」、`("")` と `("2026/11/23")` と `("2026-02-30")` → `null`。
- [ ] **Step 2:** `npx tsx --test tests/homeMeetList.test.ts` → FAIL
- [ ] **Step 3:** 実装する（`Date.UTC` と `getUTCDay`、往復して同じ日付になるかで不正日付を弾く）。
- [ ] **Step 4:** → PASS
- [ ] **Step 5: Commit** `feat(viewer): add home meet list paging and date helpers`

### Task 2: 大会一覧の見た目と「さらに表示」

**Files:**
- Modify: `components/MeetSelector.tsx`
- Test: `tests/ux3-7r3-home.test.ts`、`tests/meetSelectorList.test.ts`（新規）

**Interfaces:**
- Consumes: Task 1 の 3 つ
- Produces: `MeetSelector` に `sidePanel?: ReactNode`（Task 3 が使う）

挙動:
- 表示件数は `const [paging, setPaging] = useState({ key: filterKey, count: HOME_MEET_PAGE_SIZE })`、`filterKey = \`${season}|${series}\``。`paging.key !== filterKey` のときは 40 として扱う（effect で setState しない）。
- 一覧の上端: 「{N} 大会（新しい順）」と、PC では「1〜{shown}件」。
- 行: スマホは日付の枠（`monthDay` / `yearWeekday`、`null` なら元の文字列）＋シリーズのタグ＋大会名＋「›」。PC（`lg:`）は 4 列グリッド。行全体が既存どおり `/race/{meetId}` へのリンク。
- 末尾に `remaining > 0` のときだけ「さらに表示（残り {remaining} 件）」ボタン（`min-h-11`、全幅）。押すと `count + 40`。
- 既存の「データ更新:」表示、空のときの「条件に一致する大会がありません。」を残す。

- [ ] **Step 1: 失敗するテスト**（`meetSelectorList.test.ts`）— 45 件の `meets` で `MeetSelector` をレンダーし、`href="/race/` のリンクが 40 個、`さらに表示（残り 5 件）` がある、`45 大会` がある、`11/23` 形式の日付がある。3 件のときはボタンが無い。0 件のときは「条件に一致する大会がありません。」。ソース検査で `paging.key !== filterKey` 相当の分岐があり `useEffect` で `setPaging` していない。
- [ ] **Step 2:** → FAIL
- [ ] **Step 3:** 実装する。
- [ ] **Step 4:** `npm test` → PASS
- [ ] **Step 5: Commit** `feat(viewer): show 40 meets at a time with dated rows (VISUAL-1)`

### Task 3: 絞り込みと選手検索の配置（スマホ固定バー・PC 2 カラム）

**Files:**
- Modify: `components/MeetSelector.tsx`（レイアウト、ピル型の絞り込み）
- Modify: `components/HomeExperience.tsx`（`RiderDiscovery` を `sidePanel` として渡す）
- Modify: `components/RiderDiscovery.tsx`（スマホでは 1 行ボタンにたたむ）
- Modify: `app/page.tsx`（見出しの文字サイズだけ）
- Test: `tests/ux3-7r3-home.test.ts`、`tests/meetSelectorList.test.ts`、`tests/riderDiscovery.test.ts`

挙動:
- `MeetSelector` の外枠: `flex flex-col gap-3 lg:grid lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start lg:gap-4`。
  - 左のまとまり: `<div className="contents lg:sticky lg:top-4 lg:flex lg:max-h-[calc(100dvh-2rem)] lg:flex-col lg:gap-3 lg:overflow-y-auto">`。中に絞り込み（スマホでは `sticky top-0 z-10` のバー、PC ではカード）と `sidePanel`。
  - 右: 一覧。
- 絞り込みの `SelectTrigger` はスマホでピル型（`rounded-full`、選択中は `bg-flag-soft text-flag`）、PC ではラベルつきの通常の幅。`id` とラベル（`season-filter` / `series-filter`）は維持する。
- `RiderDiscovery`: `const [expanded, setExpanded] = useState(false)`。`lg:hidden` の 1 行ボタン（点線枠、`aria-expanded`、`aria-controls`）を先頭に置き、カード本体は `expanded ? "block" : "hidden lg:block"`。開いても入力欄にフォーカスしない。
- `app/page.tsx`: `h1` を `text-lg sm:text-2xl` に。文言は変えない。

- [ ] **Step 1: 失敗するテスト**
  - `RiderDiscovery` のレンダー結果に `aria-expanded="false"` のボタン「選手名から探す」があり、カード本体に `hidden lg:block` がある
  - `MeetSelector` に `sidePanel` を渡すとその中身が出力に含まれる。出力に `lg:grid-cols-[280px_minmax(0,1fr)]` と `sticky top-0` がある
  - `ux3-7r3-home` のフォーム配置のテスト（`sm:flex-row sm:items-center` など）は、フォームの中身を変えないので通ったままにする
- [ ] **Step 2:** → FAIL
- [ ] **Step 3:** 実装する。
- [ ] **Step 4:** `npm test` → PASS
- [ ] **Step 5: Commit** `feat(viewer): sticky home filters, collapsible rider search and desktop columns`

### Task 4: 確認・レビュー・記録

- [ ] `npm test`・`npx tsc --noEmit`・`npm run lint`・`npm run build` が通る。
- [ ] ローカルで 320px / 390px / 1366px を確認: 絞り込みバーの固定、選手検索の開閉（フォーカスが移らない）、40 件と「さらに表示」、絞り込み変更で 40 件に戻る、一覧から大会へ移って戻ったとき絞り込みが残る、`scrollWidth <= innerWidth`、読み込み中とエラーの表示。
- [ ] 最上位モデルのレビュー担当で全体レビュー。重要以上は TDD で修正。
- [ ] `docs/DESIGN.md` の UI-DEVICE-1 Status、`docs/ARCHITECTURE.md` を更新。
- [ ] Commit `docs: record UI-DEVICE-1 phase 3 results`、`feature/ui-device-phase3` を push（本番マージはしない）。
