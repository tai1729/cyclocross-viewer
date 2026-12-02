# VISUAL-2 Rider-first identity Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** サイトに「冬の朝のコース」の見た目と、シグネチャ「ラップの帯」を持つ選手の要約カードを入れ、スマホの導線を「結果 → まとめ」に組み替える。

**Architecture:** 色・書体は `app/globals.css` と `app/layout.tsx` のトークンで一括して差し替える（既存のトークン名は別名として残し、全コンポーネントの書き換えを避ける）。ラップの帯は純粋関数 `lib/lapStrip.ts` で表示用のモデルを作り、`components/LapStrip.tsx` が描画する。計算は `lib/dataTransform.ts` の既存の判定だけを使う。

**Tech Stack:** Next.js 16.3（App Router）、React 19、Tailwind CSS 4、Recharts 3、`next/font/google`、テストは `node:test` + `tsx`（`tests/*.test.ts`、`renderToStaticMarkup` とソース文字列の検査）。

**Spec:** `docs/DESIGN.md` の「Rider-first identity and race summary (VISUAL-2)」

## Global Constraints

- 新しい production dependency を追加しない。書体は `next/font/google` のみ。
- 配色: `frost #EDEFEA`、`surface #FFFFFF`、`ink #1A1D1B`、`mud #6B5A48`、`tape #F5C400`、`rule #D5D8D2`。`tape` は文字色に使わない。
- 系列色（固定順）: `#257DE0, #F47230, #00B894, #A0522D, #EE7FAC, #008A17, #6A4CE2, #EC4647`。注目選手は `ink` の 3px、比較する選手は 2px。
- 書体: 見出し Dela Gothic One（サイト名と要約カードの選手名だけ）、本文 Murecho、数字 Barlow Semi Condensed 500/700 を `tabular-nums` で。日本語の書体は `preload: false`。
- 文字サイズは 12 / 14 / 16 / 20 / 32px（PC の要約カードの総合タイムと順位だけ 40px）。11px 以下は使わない。
- 角丸 6px、影なし、カードの中にカードを置かない。
- 状態を色だけで伝えない。値を補完・推定しない。欠損をまたいでつながない。DNF の順位の数字を出さない。
- 320px / 390px でページの横スクロールなし。主要な操作は 44px 相当で、フォーカスが見えること。
- 共有 URL（`category` / `rider` / `compare` / `fixed` / `tab` / `lap`）の互換を保つ。
- 各タスクの完了前に `npm test`、`npx tsc --noEmit`、`npm run lint` を通す。段階の最後に `npm run build` も通す。
- Next.js のコードを書く前に `node_modules/next/dist/docs/` の該当ページを読む（AGENTS.md）。
- コミットの末尾に `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` を付ける。

## Review Focus

1. **1 時間を超えるレース**: 総合タイムが 60 分を超えても `formatSecToClock` の表記（例 `62:15`）で崩れずに要約カードに収まる。→ Task 4 にテストを追加。
2. **1 周しか記録がない選手・全周が欠損の選手**: ラップの帯で基準が出せず、棒のないマスだけになり、例外にならない。→ Task 3 にテストを追加。
3. **注目選手が最下位・最上位のとき**: 相対位置の片側にしか選手がいなくても、色の枠がずれない（-1 が常に枠 1）。→ Task 2 にテストを追加。
4. **1 周目が短い StartLoop（`excludeFirstLap` が true で 1 周目が最速）**: 帯の「最速」の印は 1 周目に付けない。カードの「最速ラップ」表示（既存の計算）とは別に、帯では 2 周目以降から選ぶ。→ Task 3 にテストを追加。
5. **日付が不正な大会**: 週の見出しでまとめられず、元の文字列のまま 1 件ずつ並び、一覧が壊れない。→ Task 6 にテストを追加。

---

### Task 0: モックアップの確認（利用者のゲート）

**Files:**
- Create: スクラッチパッドの `visual-2-mockup.html`（リポジトリには入れない）

- [ ] **Step 1:** `https://raw.githubusercontent.com/` 上の collector の `meets.json` と、九州クロス第1戦（`KYU-267-001`）の ME1 と、周回数の多いカテゴリー 1 つの race JSON を取得する（取得元の URL は `lib/dataSource.ts` の定数を使う）。
- [ ] **Step 2:** 1 枚の静的な HTML に、トークン（色・書体）、ヘッダーの帯、要約カード（選手名・順位・総合タイム・最速/平均・ラップの帯・順位の動き）、比較する選手の線の色見本、トップの週の見出しと行 3 件を、スマホ幅（390px）と PC 幅の 2 枠で並べる。書体は Google Fonts の CSS を `<link>` で読む。
- [ ] **Step 3:** Artifact で公開し、利用者に色・書体・カードを確認してもらう。**利用者の承認が出るまで Task 1 に進まない。** 変更が出たら `docs/DESIGN.md` の VISUAL-2 を直してから進む。

---

### Task 1: トークン・書体・ヘッダー・カードの形（段階 1、ブランチ `feature/visual-2-tokens`）

**Files:**
- Modify: `app/globals.css`（`@theme inline` と `:root`）
- Modify: `app/layout.tsx`
- Create: `components/SiteHeader.tsx`
- Modify: `components/feedback/FeedbackEntry.tsx`（見た目だけ）
- Modify: `components/ui/card.tsx`（角丸・影）
- Test: `tests/visualTokens.test.ts`

**Interfaces:**
- Produces: Tailwind のトークン `frost` / `surface` / `ink` / `mud` / `tape` / `rule`、フォント変数 `--font-display` / `--font-sans` / `--font-num`、ユーティリティ `font-display` / `font-num`。
- 既存の名前は別名として残す: `paper`→frost、`paper-line`→rule、`flag`→ink、`flag-soft`→`#E2E5DF`（中立の淡い面）、`accent-bar`→mud。`--primary`/`--ring` は ink、`--background` は frost、`--border`/`--input` は rule、`--accent`/`--secondary`/`--muted` は `#E2E5DF`、`--muted-foreground` は mud、`--chart-4` は mud、`--radius` は `0.375rem`。

- [ ] **Step 1: 失敗するテストを書く** — `tests/visualTokens.test.ts`（`globals.css` と `layout.tsx` をソース文字列として読む）:
  - `--color-tape: #f5c400`、`--color-frost: #edefea`、`--color-ink: #1a1d1b`、`--color-mud: #6b5a48`、`--color-rule: #d5d8d2` を含む（大文字小文字は無視）。
  - `--color-flag:` の値が `var(--color-ink)` か `#1a1d1b`。
  - `layout.tsx` が `Dela_Gothic_One`、`Murecho`、`Barlow_Semi_Condensed` を import し、`Geist` を import しない。
  - `layout.tsx` が `<SiteHeader` を描画する。
- [ ] **Step 2:** `npm test` で失敗を確認する。
- [ ] **Step 3:** `node_modules/next/dist/docs/` の font の章を読み、`app/layout.tsx` で 3 書体を `variable` 付きで読み込む（Dela Gothic One は `weight: "400"`、Barlow Semi Condensed は `weight: ["500","700"]`、日本語の 2 書体は `preload: false`）。`globals.css` に上のトークンと別名、`--font-num` を追加し、`body` の `font-family` を Murecho にする。
- [ ] **Step 4:** `components/SiteHeader.tsx` を作る: `ink` 地・高さ 48px の帯、左に `/` へのリンク「AJOCC ラップビューア」（`font-display`、白）、右に `FeedbackEntry`（白文字のリンク風、44px の押せる範囲）。`layout.tsx` の `<header>` を置き換える。トップの `h1`（SEO-RESULT-1）は残す。
- [ ] **Step 5:** `components/ui/card.tsx` から影を外す。入れ子のカード（分析パネルの中のカード）は、外側を枠なしにするか内側を区切り線にして解消する（対象は `AnalysisControlDeck`・`ChartTabs` の周辺。ブラウザで入れ子を見つけて直す）。
- [ ] **Step 5b:** `components/` と `app/` の `text-[10px]` / `text-[11px]` を `text-xs`（12px）に置き換える（`grep -rn "text-\[1[01]px\]" components app`）。320px で値が入りきらなくなった箇所は、折り返しではなく余白で調整する。
- [ ] **Step 6:** `npm test` が通ることを確認する。既存テストで `bg-flag` などのクラス名を見ているもの（`tests/chartTabs.test.ts:157`、`tests/resultsTableDiscovery.test.ts:190`）は、別名を残すので変更不要のはず。落ちたら意図に合わせて直す。
- [ ] **Step 7:** `font-num` で `tabular-nums` が効くことをブラウザで確認する（`javascript_tool` で `1111` と `8888` の幅が同じ）。効かなければ数字の書体を IBM Plex Mono に替える。
- [ ] **Step 8:** `npx tsc --noEmit`、`npm run lint` を通してコミットする（`feat(viewer): winter-course tokens, fonts and site header`）。

### Task 2: 比較する選手の色を相対位置で固定する

**Files:**
- Modify: `lib/chartSeriesStyles.ts`
- Test: `tests/chartSeriesStyles.test.ts`（既存の色の配列に依存するテストを書き換える）

**Interfaces:**
- Produces:
  - `export const SERIES_COLORS: readonly string[]`（Global Constraints の 8 色、この順）
  - `export function contextSlotForOffset(offset: number): number` — `(|offset| - 1) * 2 + (offset > 0 ? 1 : 0)`。`offset === 0` は `-1`。
  - `FIXED_RIDER_COLORS` は `SERIES_COLORS` と同じ並び。`PRIMARY_RIDER_STYLE.color = "#1A1D1B"`、`strokeWidth: 3`。`FIXED_RIDER_STYLE.strokeWidth = 2`、`CONTEXT_RIDER_STYLE.strokeWidth = 2`。`BACKGROUND_RIDER_STYLE.color = "#C5C9C2"`。
  - `buildRiderSeriesStyles` のシグネチャは変えない。参考選手の色・破線・印は、注目選手との `finalPosition` の差から `contextSlotForOffset` で決める。枠が 8 以上なら色は `#555555`（凡例・ツールチップには個別に残す。背景の灰色線とは別）。破線と印は `枠 % 配列長`。注目選手が `riders` にいないときは、今の並び順の番号を枠として使う。
  - `CONTEXT_RIDER_COLORS` は削除する。

- [ ] **Step 1: 失敗するテストを書く**:
  - `contextSlotForOffset(-1) === 0`、`(1) === 1`、`(-2) === 2`、`(2) === 3`、`(-4) === 6`、`(4) === 7`、`(5) === 9`。
  - 「範囲を広げても色が変わらない」: 9 人のレースで注目選手が 5 位。±2 の 5 人で作った style と ±3 の 7 人で作った style で、4 位・6 位の選手の `color` と `strokeDasharray` が同じ。
  - 「注目選手が 1 位」: 2 位の選手は `SERIES_COLORS[1]`、3 位は `SERIES_COLORS[3]`（Review Focus 3）。
  - 「±5 の外側」: 注目選手との差が 5 の選手の色は `#555555` で、`role` は `"context"`。
  - 注目選手の style は `color: "#1A1D1B"`、`strokeWidth: 3`。
- [ ] **Step 2:** `npm test` で失敗を確認する。
- [ ] **Step 3:** 上の Interfaces の通りに実装する。
- [ ] **Step 4:** `npm test`、`npx tsc --noEmit`、`npm run lint` を通す。ブラウザで ±2 → ±3 → ±2 と切り替えて、色が変わらないことを目で確認する。
- [ ] **Step 5:** コミットする（`feat(viewer): fix comparison colors to relative position`）。段階 1 の最後なので `npm run build` を通し、Preview で利用者に確認してもらう。

### Task 3: ラップの帯のモデル（段階 2、ブランチ `feature/visual-2-summary`）

**Files:**
- Create: `lib/lapStrip.ts`
- Modify: `lib/dataTransform.ts`（`getMedian` を `export` するだけ）
- Test: `tests/lapStrip.test.ts`

**Interfaces:**
- Consumes: `getValidCheckpoints(rider)`、`getValidTimedLaps(rider)`、`getMedian(values)`、`formatSecToClock(sec)`（`lib/dataTransform.ts`）。`rider` は `createRaceAnalysis(race).race` の選手（補正済み）を渡す前提。
- Produces:

```ts
export const LAP_STRIP_FULL_SCALE_RATIO = 0.05; // 基準の 5% の差で棒が最大

export type LapStripCell =
  | { kind: "measured"; lapNumber: number; lapTimeSec: number;
      /** -1..1。負 = 基準より速い（上向き）、正 = 遅い（下向き）。基準がないときは null */
      scaled: number | null; isFastest: boolean }
  | { kind: "start"; lapNumber: 1; lapTimeSec: number }   // excludeFirstLap のときの 1 周目
  | { kind: "missing"; lapNumber: number };

export interface LapStripModel {
  cells: LapStripCell[];
  baselineSec: number | null;
  fastestLapNumber: number | null;
  /** 例: 「8周。最速 5周目 7:10。基準より遅い周は 4・7・8周目」 */
  ariaLabel: string;
}

export function buildLapStrip(
  rider: Rider,
  options: { excludeFirstLap: boolean },
): LapStripModel | null; // 有効なチェックポイントがなければ null
```

- マスは 1 周目から、その選手の最後の有効チェックポイントの周回まで。単周タイムが使えない周は `missing`。
- 基準 = 2 周目以降の有効な単周タイムの中央値。1 つもなければ `null`。
- `scaled = clamp((lapTimeSec - baselineSec) / (baselineSec * LAP_STRIP_FULL_SCALE_RATIO), -1, 1)`。
- 最速 = 2 周目以降の単周タイムが最小の周（同タイムなら周回の小さい方）。2 周目以降がなく、1 周目が `measured` のときだけ 1 周目。

- [ ] **Step 1: 失敗するテストを書く**（`tests/riderHeadline.test.ts` の `laps()` / `rider()` と同じ形のヘルパーを使う）:
  - 8 周・欠損なし: `cells.length === 8`、すべて `measured`、`baselineSec` は 2〜8 周の中央値、`fastestLapNumber` は最小の周。
  - 3 周目の単周タイムが 0（不正）: 3 周目が `missing`、2 周目と 4 周目は `measured` のまま。
  - DNF で 5 周目まで記録: `cells.length === 5`。
  - `excludeFirstLap: true`: 1 周目が `kind: "start"`。1 周目が全周で最短でも `fastestLapNumber !== 1`（Review Focus 4）。
  - 1 周しか記録がない: `baselineSec === null`、唯一のマスの `scaled === null`、例外を投げない（Review Focus 2）。
  - 基準より 10% 遅い周の `scaled === 1`、5% 速い周の `scaled === -1`、基準と同じ周は `0`。
  - `ariaLabel` が「8周。最速 5周目 7:10。」で始まる。
  - 有効なチェックポイントがない選手は `null`。
- [ ] **Step 2:** `npm test` で失敗を確認する。
- [ ] **Step 3:** `lib/lapStrip.ts` を実装し、`lib/dataTransform.ts` の `getMedian` に `export` を付ける。
- [ ] **Step 4:** `npm test`、`npx tsc --noEmit`、`npm run lint` を通す。
- [ ] **Step 5:** コミットする（`feat(viewer): lap strip model`）。

### Task 4: 要約カードとラップの帯の部品

**Files:**
- Create: `components/LapStrip.tsx`
- Modify: `components/RiderHeadlineCard.tsx`（要約カードに作り替える。名前は据え置き）
- Modify: `lib/riderHeadline.ts`
- Modify: `components/SummaryCard.tsx`（レース展開の節を外す: 要約カードと重複するため）
- Modify: `components/RaceViewer.tsx`（モデルを作って渡す）
- Test: `tests/riderHeadline.test.ts`、`tests/lapStripComponent.test.ts`

**Interfaces:**
- Consumes: `buildLapStrip`（Task 3）、`getLapTimeChartPresentation(race).excludeFirstLap`、`getRaceStory`、`getValidCheckpoints`。
- Produces:
  - `lib/riderHeadline.ts`:
    - `export interface RankJourney { first: { lapNumber: number; rank: number }; best: { lapNumber: number; rank: number }; last: { lapNumber: number; rank: number } }`
    - `export function getRankJourney(rider: Rider): RankJourney | null` — 有効チェックポイントの `rankAtLap` から、最初・最小（同順位なら早い周）・最後。チェックポイントがなければ `null`。
    - `export function getResultTimeLabel(summary: RiderSummary | null): string | null` — finished は `formatSecToClock(totalTimeSec)`、lapped は `-N周`、dnf と unavailable は `null`。
    - `getRiderHeadlineStats` は値がない項目を返さない。優勝者（finished かつ position 1）のトップ差は `{ label: "トップ差", value: "トップでゴール", detail: "1位" }`。
  - `components/LapStrip.tsx`: `export function LapStrip(props: { model: LapStripModel; size: "full" | "mini"; onActivate?: () => void })`。`role="img"` と `aria-label={model.ariaLabel}`。`onActivate` があるときは全体を `<button>`（44px 以上）で包み、`aria-label` は「ラップ詳細を見る。」+ ariaLabel。`missing` は斜線（`repeating-linear-gradient`）、`start` は棒なしで「S」、最速のマスは `tape` 地に文字「最速」（`full` のみ。`mini` では `tape` の地だけ）。速い周の棒は上向き `ink`、遅い周は下向き `mud`。15 周を超えるときは周回番号を 5 周ごとだけ出す。
  - `RiderHeadlineCard` の props: `{ rider: Rider; summary: RiderSummary | null; lapStrip: LapStripModel | null; rankJourney: RankJourney | null; raceStory: RaceStory | null; onOpenLapDetail?: () => void }`。

- [ ] **Step 1: 失敗するテストを書く**:
  - `tests/riderHeadline.test.ts`: 既存の `"—"` を期待しているアサーション（90 行目・125〜127 行目付近）を書き換える。優勝者のトップ差は `"トップでゴール"`。記録のない選手の stats に `"—"` を含む値が 1 つもない。`getRankJourney` が「1 周目 3 位 → 2 周目 1 位 → 最終周 2 位」の選手で `{first:{1,3}, best:{2,1}, last:{8,2}}` を返す。`getResultTimeLabel` が 3735 秒の完走で `"62:15"` を返す（Review Focus 1）。DNF で `null`。
  - `RiderHeadlineCard` を `renderToStaticMarkup` で描画して: 選手名が `font-display` の要素にある。DNF のとき順位の数字（`位`）が出ず「DNF」が出る。`—` の文字が出ない。「1周目 3位 → 最高 1位 → 最終周 2位」の文がある。
  - `tests/lapStripComponent.test.ts`: `missing` のマスに `aria-hidden` 以外の読み上げで「記録なし」が含まれる、最速のマスに文字「最速」、`role="img"`、`onActivate` 付きで `<button` になる。
- [ ] **Step 2:** `npm test` で失敗を確認する。
- [ ] **Step 3:** `lib/riderHeadline.ts` と `components/LapStrip.tsx` を実装する。
- [ ] **Step 4:** `RiderHeadlineCard` を要約カードにする（ASCII 図は `docs/DESIGN.md` の VISUAL-2「要約カード」）。1 枚のカード、上段に名前（`font-display` 20px、PC 32px）と順位（`font-num`）、中段に総合タイム（`font-num` 32px、PC 40px）と stats を 1 行、区切り線、ラップの帯（`size="full"`）、順位の動きの 1 行、`raceStory.phaseNarratives`（なければ `narrative`）。`SummaryCard` からレース展開の節を外す。
- [ ] **Step 5:** `RaceViewer.tsx` で `analysisRace` の選手から `buildLapStrip` と `getRankJourney` を `useMemo` で作り、3 か所の `<RiderHeadlineCard` に渡す。`onOpenLapDetail` は `setLapDetailOpen(true)` してラップ詳細へスクロールする（スマホは `changeMobileTab("summary")` も）。
- [ ] **Step 6:** `npm test`、`npx tsc --noEmit`、`npm run lint` を通す。ブラウザで 320 / 390 / 1366px、完走・周回遅れ・DNF の選手を見て、横スクロールがないこと、帯が崩れないことを確認する。
- [ ] **Step 7:** コミットする（`feat(viewer): rider summary card with lap strip`）。`npm run build` を通し、Preview で利用者に確認してもらう。

### Task 5: スマホの導線（段階 3、ブランチ `feature/visual-2-mobile-flow`）

**Files:**
- Modify: `lib/mobileRaceTabs.ts`
- Modify: `components/RaceViewer.tsx`
- Modify: `components/RaceResultsTable.tsx`（ラベルの文言）
- Modify: `docs/DESIGN.md`（UI-DEVICE-1 の「初期タブ」の行に VISUAL-2 で変更した旨を追記）
- Test: `tests/mobileRaceTabs.test.ts`、`tests/raceViewerMobileTabs.test.ts`

**Interfaces:**
- Produces:
  - `MOBILE_RACE_TABS` の並び: 結果 / まとめ / グラフ。
  - `INITIAL_MOBILE_RACE_TAB` を削除し、`export function getInitialMobileRaceTab(hasRiderInUrl: boolean): MobileRaceTab`（`true` → `"graph"`、`false` → `"results"`）を追加する。
  - `RaceViewer` は `useState(() => getInitialMobileRaceTab(urlViewState.selfRiderId !== null))`。`selectRiderFromResults` は `setMobileTab("summary")` と `scrollTo({ top: 0 })`。

- [ ] **Step 1: 失敗するテストを書く**:
  - `getInitialMobileRaceTab(false) === "results"`、`(true) === "graph"`。
  - タブのラベルが `["結果", "まとめ", "グラフ"]`。
  - `raceViewerMobileTabs.test.ts`: `getInitialMobileRaceTab` を使っている。`selectRiderFromResults` の中に `setMobileTab("summary")` と `scrollTo({ top: 0 })` がある（既存の `"graph"` のテストを置き換える）。
- [ ] **Step 2:** `npm test` で失敗を確認する。
- [ ] **Step 3:** 実装する。結果表の絞り込み欄の見出しを「名前で探す」にし、placeholder は「選手名またはAJOCCコード」のまま。自動フォーカスはしない。
- [ ] **Step 4:** `npm test`、`npx tsc --noEmit`、`npm run lint` を通す。375px のタッチのエミュレーションで、`rider` なしの URL が結果タブから始まること、行タップでまとめタブの先頭に要約カードが出ること、`?rider=` 付きの URL がグラフタブから始まることを確認する。
- [ ] **Step 5:** `docs/DESIGN.md` の UI-DEVICE-1 の初期タブの行に「VISUAL-2（2026-12-02）で、URL に rider がないときは結果タブに変更」と追記してコミットする（`feat(viewer): mobile flow opens results and lands on summary`）。`npm run build` を通し、Preview で利用者に確認してもらう。

### Task 6: トップページの週ごとの見出し（段階 4、ブランチ `feature/visual-2-home`）

**Files:**
- Modify: `lib/homeMeetList.ts`
- Modify: `components/MeetSelector.tsx`
- Test: `tests/homeMeetList.test.ts`、`tests/meetSelectorList.test.ts`

**Interfaces:**
- Produces:

```ts
export interface MeetWeekGroup<T extends { meetDate: string }> {
  key: string;          // 週の火曜の YYYY-MM-DD（週は火〜月）。日付が不正なら `invalid:${index}`
  label: string;        // 例「11月29日(土)・30日(日)」「11月30日(日)・12月1日(月)」。不正なら元の文字列
  isLatest: boolean;    // 渡した配列の最初のグループだけ true（不正な日付のグループは除く）
  meets: T[];
}
export function groupMeetsByWeek<T extends { meetDate: string }>(meets: readonly T[]): MeetWeekGroup<T>[];
```

- 入力は表示中の（開催日の新しい順の）大会。週は火曜始まり（火〜月。月曜の祝日を前の週末に含める）で、`meetDate` から UTC で計算する。見出しの日付は古い順に、同じ月なら 2 つ目以降の月を省く。

- [ ] **Step 1: 失敗するテストを書く**:
  - 2026-11-28(土)・11-29(日)・11-29・11-22(日)・11-23(月) → 2 グループ。1 つ目の label が `"11月28日(土)・29日(日)"` で `isLatest: true`、2 つ目が `"11月22日(日)・23日(月)"` で `isLatest: false`。
  - 2026-11-30(月)と 12-01(火)は別の週になる（11/30 は 11/24〜11/30 の週）。
  - 2026-12-29(火)・2027-01-03(日) は同じ週で、label が `"12月29日(火)・1月3日(日)"`。
  - `meetDate: "2026-13-40"` の大会は単独のグループになり、label が元の文字列（Review Focus 5）。
  - `MeetSelector` の描画（`meetSelectorList.test.ts`）に `最新` のラベルと週の見出しの `<h3` が出る。
- [ ] **Step 2:** `npm test` で失敗を確認する。
- [ ] **Step 3:** `groupMeetsByWeek` を実装し、`MeetSelector` の一覧を、表示中の範囲を `groupMeetsByWeek` でまとめた見出し（`h3`、「最新」は `ink` 地に白文字のタグ）とリストの繰り返しにする。PC の行の grid を `lg:grid-cols-[6.5rem_auto_minmax(0,1fr)_1rem]` にして、タグと大会名の間の空白をなくす。シリーズのタグは `mud` の文字と枠、12px。
- [ ] **Step 4:** `npm test`、`npx tsc --noEmit`、`npm run lint` を通す。390px / 1366px で見出しと「さらに表示」を確認する。
- [ ] **Step 5:** コミットする（`feat(viewer): group meets by race weekend`）。`npm run build` を通し、Preview で利用者に確認してもらう。

### Task 7: PC の結果表と説明文の整理（段階 5、ブランチ `feature/visual-2-desktop-table`）

**Files:**
- Modify: `components/RaceResultsTable.tsx`
- Modify: `components/RaceViewer.tsx`
- Modify: `components/MeetSelector.tsx`（説明文）
- Test: `tests/resultsTableDiscovery.test.ts`

**Interfaces:**
- Consumes: `buildLapStrip`（Task 3）、`LapStrip`（Task 4、`size="mini"`）。
- Produces: `RaceResultsTable` の props に `lapStrips?: Readonly<Record<string, LapStripModel | null>>` を追加する。`density === "compact"`（PC の左カラム）のときだけ、名前の下に `LapStrip size="mini"`（高さ 16px、`onActivate` なし）を出す。

- [ ] **Step 1: 失敗するテストを書く**:
  - `lapStrips` を渡した compact の表で、各行に `role="img"` の帯がある。compact でない表には出ない。
  - 「＋比較」のボタンが残り、`aria-label` が今のまま（`〇〇を比較に加える`）。
- [ ] **Step 2:** `npm test` で失敗を確認する。
- [ ] **Step 3:** 実装する。`RaceViewer` で `analysisRace.riders` 全員の `buildLapStrip` を `useMemo` で作って渡す。「＋比較」は枠なし・`mud` の文字の小さなボタンにする（押せる範囲は 44px 相当を維持）。選択中の行の左端の帯を `tape` にする（`shadow-[inset_4px_0_0_var(--color-tape)]`）。
- [ ] **Step 4:** ラベルを言い直しているだけの説明文を消す: `MeetSelector.tsx` の「大会のシーズンを絞り込みます。」「選択中シーズン内のシリーズを絞り込みます。」、`RaceViewer.tsx` の「この大会のカテゴリーを選択します。」。`aria-describedby` の参照も外す。グラフの読み方の説明は 1 行に縮める（`lib/chartReadingGuide.ts` の文言は変えず、表示の行数だけ）。
- [ ] **Step 5:** `npm test`、`npx tsc --noEmit`、`npm run lint`、`npm run build` を通す。1024 / 1366 / 1920px で帯と行の高さ、64 名のカテゴリーでの描画の重さ（行クリックの反応が今と同程度）を確認する。
- [ ] **Step 6:** コミットする（`feat(viewer): lap strips in desktop results and quieter helper text`）。Preview で利用者に確認してもらう。

### Task 8: 仕上げの確認

- [ ] **Step 1:** すべての段階をまとめた状態で `npm test`、`npx tsc --noEmit`、`npm run lint`、`npm run build` を通す。
- [ ] **Step 2:** 320 / 390 / 1366px で、トップ・大会ページ・ご意見の画面・not-found・読み込み中・エラー（ネットワークを切る）を見て、横スクロールがなく、フォーカスが見えることを確認する。
- [ ] **Step 3:** モバイルの Lighthouse の Performance を、本番（今）と Preview で比べる。10 点以上下がったら利用者に相談する。
- [ ] **Step 4:** `docs/DESIGN.md` の VISUAL-2 の Status に実装の記録（ブランチ、テスト数、確認したこと）を追記する。本番への反映は利用者の確認を取ってから行う。
