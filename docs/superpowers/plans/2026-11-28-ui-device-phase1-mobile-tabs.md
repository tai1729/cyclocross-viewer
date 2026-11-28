# UI-DEVICE-1 Phase 1: スマホのレース画面（下部タブ）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 1024px 未満のレース画面を「結果 / グラフ / まとめ」の下部タブ構成にし、VISUAL-1 の選手カード・成績カード・下線タブを載せ、GitHub リンクを削除する。

**Architecture:** `RaceViewer` は `isDesktop`（既存の `useIsDesktopPresentation`）で分岐する。PC（≥1024px）の構成は Phase 2 まで変えない。スマホでは下部タブの選択（メモリ上の state）で 3 つのパネルのうち 1 つだけを描画し、ページ全体のスクロール 1 本だけにする。表示用の判断（順位の見せ方・成績カードの値・タブとスクロール位置）は `lib/` の純粋関数に置き、`node:test` で検証する。

**Tech Stack:** Next.js 16 App Router、React 19、TypeScript、Tailwind、lucide-react（導入済み）、`node:test` + `tsx`、`renderToStaticMarkup`。

**Spec:** `docs/DESIGN.md` の UI-DEVICE-1（「スマホ（<1024px）のレース画面」「共通の変更」）と VISUAL-1（「レース画面」）。

**ブランチ:** `feature/ui-device-phase0` の先端から `feature/ui-device-phase1` を作る。Phase 0 と合わせて最後に `main` へマージする（マージは利用者の承認後）。

## Global Constraints

- 画面の切り替え基準は 1024px（`(min-width: 1024px)`）。1024px 以上の構成・挙動は変えない（GitHub リンク削除と VISUAL-1 のタブの見た目だけは全幅に効く）。
- スマホの初期タブは「グラフ」。タブの状態は URL・共有リンクに含めない。
- 自動フォーカスでテキスト入力にフォーカスを移さない。スクロールできる領域はページ 1 つだけ（入れ子スクロールを作らない）。
- DNF の `finalPosition` は公式順位として表示しない。欠損値を補完・推定しない。
- 新しい production dependency を追加しない。操作対象は 44px 相当、フォーカスが見え、状態を色だけで伝えない。
- 完了前に `npm test`・`npx tsc --noEmit`・`npm run lint`・`npm run build` をすべて通す。

## Review Focus

1. グラフ化できる選手が 0 人のカテゴリー: グラフタブで「注目選手を選択してください」相当の表示と「結果から選手を選ぶ」ボタンが出て、空白画面にならない（Task 5 のテスト）。
2. 公式表記つき順位（`status: "annotated-rank"`、`officialPositionLabel`）: 選手カードは数値順位ではなく公式表記を出す（Task 2 のテスト）。
3. 320px 幅で成績カード 3 枚に長い値（`+12:34`、`-2周`、`記録なし`）が入っても 1 行に収まり横スクロールしない（Task 7 のブラウザ確認）。
4. 保存したスクロール位置より短いパネルへ戻ったとき: `scrollTo` はブラウザがクランプするだけで、エラーやちらつきが出ない（Task 7 のブラウザ確認）。
5. 画面幅をまたいで回転・リサイズしたとき（スマホ⇔PC）: 選んだ選手・比較・グラフ種別は保たれ、PC 側に下部タブが残らない（Task 5 のテスト: `isDesktop` で下部タブを描画しない）。

---

### Task 1: GitHub リンクの削除

**Files:**
- Modify: `components/RaceHeader.tsx`（`getRaceSourceUrl` の import と「取得元データ (GitHub)」の `<a>` を削除）
- Test: `tests/raceHeader.test.ts`（新規）

**Interfaces:** Produces: なし（`lib/raceMetadata.ts` の `getRaceSourceUrl` は他で使われていなければ残してよい。既存テストが参照しているため削除しない）。

- [ ] **Step 1: 失敗するテスト** — `RaceHeader` を最小の `RaceResult`（riders 空、`raceId: "KNS-267-004"`）で `renderToStaticMarkup` し、`assert.doesNotMatch(html, /GitHub/)`、`assert.doesNotMatch(html, /raw\.githubusercontent|github\.com/)`、`assert.match(html, /公式リザルト/)`。
- [ ] **Step 2:** `npx tsx --test tests/raceHeader.test.ts` → FAIL（GitHub が含まれる）
- [ ] **Step 3:** リンクを削除する。
- [ ] **Step 4:** 同コマンド → PASS
- [ ] **Step 5: Commit** `feat(viewer): remove the GitHub source link from the race header`

### Task 2: 選手カード（順位）と成績カード 3 枚

**Files:**
- Create: `lib/riderHeadline.ts`
- Create: `components/RiderHeadlineCard.tsx`
- Modify: `app/globals.css`（`--color-accent-bar: #92622b;` を `@theme inline` に追加）
- Test: `tests/riderHeadline.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export type RiderRankHeadline =
    | { kind: "ranked"; total: number; positionLabel: string; lapDeficit: number | null }
    | { kind: "dnf" }
    | { kind: "unavailable" };
  export interface HeadlineStat { label: string; value: string; detail: string }
  export function getRiderRankHeadline(summary: RiderSummary | null, rider: Rider): RiderRankHeadline;
  export function getRiderHeadlineStats(summary: RiderSummary | null, rider: Rider): HeadlineStat[]; // 常に 3 件
  export function RiderHeadlineCard(props: { rider: Rider; summary: RiderSummary | null }): JSX.Element;
  ```
- Consumes: `getRiderSummary` / `RiderSummary` / `RiderResult`、`getLapStatistics`、`getMeasuredLapRows`、`formatGapSec`、`formatSecToClock`（すべて `lib/dataTransform.ts`）。

規則（VISUAL-1）:
- `ranked`: `total = summary.totalRiders`。`positionLabel` は `officialPositionLabel ?? \`${result.position}位\``。`lapped` のとき `lapDeficit = result.lapDeficit`、それ以外 `null`。表示は「{total}人中」（小）＋ `positionLabel`（大・`text-flag`・`tabular-nums`）、`lapDeficit` があれば下に「-{n}周」。
- `dnf`: 「DNF」とだけ表示（数字なし）。`summary.result.kind === "dnf"` または summary が null で `rider.status === "dnf"`。
- `unavailable`: 「順位確認不可」。
- stats 1 枚目: 通常は `トップ差`（`lapped` → `-{n}周`、1 位 → `—`、それ以外 `formatGapSec(gapToLeaderSec)`、detail `最終周`）。DNF は `離脱時点の差`（`gapToLeaderAtCheckpointSec` が null → `—`、detail `記録なし`）。
- stats 2 枚目: `最速ラップ` = `formatSecToClock(fastestLap.lapTimeSec)`、detail `{lapNumber}周目`。無ければ `—` / `記録なし`。
- stats 3 枚目: `平均ラップ` = `formatSecToClock(averageLapTimeSec)`、detail `実測{getMeasuredLapRows(rider).length}周`。無ければ `—` / `記録なし`。
- カード: 白背景・`border-paper-line`・上辺 3px `border-t-accent-bar`。値は `font-mono tabular-nums`、320px で 3 枚 1 行（`grid-cols-3`、値 `text-[15px] max-[359px]:text-[13px]`、`whitespace-nowrap`）。

- [ ] **Step 1: 失敗するテスト**（テストデータは `tests/` 既存のフィクスチャ生成方法に合わせる）
  - `finished 6位 / 24人` → `{kind:"ranked", total:24, positionLabel:"6位", lapDeficit:null}`
  - `lapped` → `lapDeficit: 1`、stats[0].value `-1周`
  - `officialPositionLabel: "6位(同着)"` → `positionLabel: "6位(同着)"`
  - DNF → `{kind:"dnf"}`、stats[0].label `離脱時点の差`、レンダー結果に `DNF` があり `/\d+人中/` が無い
  - 実測ラップ 0 件 → stats[1] と stats[2] が `—` / `記録なし`
  - 1 位 → stats[0].value `—`
- [ ] **Step 2:** `npx tsx --test tests/riderHeadline.test.ts` → FAIL（モジュールなし）
- [ ] **Step 3:** `lib/riderHeadline.ts` と `components/RiderHeadlineCard.tsx` を実装し、トークンを追加する。
- [ ] **Step 4:** 同コマンド → PASS
- [ ] **Step 5: Commit** `feat(viewer): add rider headline card with rank and lap stats (VISUAL-1)`

### Task 3: 下部タブとタブごとのスクロール位置

**Files:**
- Create: `lib/mobileRaceTabs.ts`
- Create: `components/MobileRaceTabBar.tsx`
- Modify: `app/globals.css`（`.mobile-race-tabbar` の固定配置と safe-area、`.has-mobile-race-tabbar` の下余白 `calc(3.5rem + env(safe-area-inset-bottom))`）
- Test: `tests/mobileRaceTabs.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export type MobileRaceTab = "results" | "graph" | "summary";
  export const MOBILE_RACE_TABS: readonly { id: MobileRaceTab; label: "結果" | "グラフ" | "まとめ" }[];
  export const INITIAL_MOBILE_RACE_TAB: MobileRaceTab; // "graph"
  export function mobileRaceTabPanelId(tab: MobileRaceTab): string; // "race-panel-results" など
  export function MobileRaceTabBar(props: { activeTab: MobileRaceTab; onChange: (tab: MobileRaceTab) => void }): JSX.Element;
  ```
- バーは `<nav aria-label="表示の切り替え">` 内の `role="tablist"`。各タブは `role="tab"`、`aria-selected`、`aria-controls={mobileRaceTabPanelId(id)}`、高さ 56px、選択中は `text-flag font-bold` と上辺の帯（色以外でも分かる）。`lg:hidden` を付ける。アイコンは lucide（`ListOrdered` / `ChartLine` / `ClipboardList`）を `aria-hidden` で添える。

- [ ] **Step 1: 失敗するテスト** — `INITIAL_MOBILE_RACE_TAB === "graph"`、ラベル順が `結果, グラフ, まとめ`、レンダー結果で `aria-selected="true"` が activeTab のタブだけ、`aria-controls="race-panel-graph"` を含む、`lg:hidden` を含む。
- [ ] **Step 2:** `npx tsx --test tests/mobileRaceTabs.test.ts` → FAIL
- [ ] **Step 3:** 実装する。
- [ ] **Step 4:** → PASS
- [ ] **Step 5: Commit** `feat(viewer): add mobile race bottom tab bar`

### Task 4: 選手の「変更」を結果タブへの移動に置き換え、入れ子スクロールを除く

**Files:**
- Modify: `components/RiderSelector.tsx`（`presentation` の `"mobile-modal"` を `"mobile-link"` に置き換え。新 prop `onRequestChange?: () => void`。`mobile-link` では「変更」ボタンが `onRequestChange` を呼ぶ。`MobileRiderPickerDialog` の import と描画を削除）
- Delete: `components/MobileRiderPickerDialog.tsx`（設計で廃止が決まっている）
- Modify: `components/AnalysisControlDeck.tsx`（新 prop `onRequestRiderChange?: () => void` を `RiderSelector` へ渡す。スマホは `presentation="mobile-link"`）
- Modify: `components/MobileComparisonDisclosure.tsx`（指定選手リストの `max-h-[min(70dvh,32rem)] overflow-y-auto overscroll-contain` を外し、ページのスクロールに乗せる）
- Test: `tests/mobileControlPresentation.test.ts`（既存を更新）

**Interfaces:**
- Consumes: なし
- Produces: `AnalysisControlDeck` の `onRequestRiderChange`（Task 5 が使う）

- [ ] **Step 1: 失敗するテスト**（既存テストの `mobile-modal` / ダイアログ前提の箇所を置き換える）
  - `components/MobileRiderPickerDialog.tsx` が存在しない（`fs.existsSync` が false）
  - `RiderSelector` を `presentation: "mobile-link"` でレンダーすると「変更」があり `<dialog` が無い
  - `MobileComparisonDisclosure.tsx` のソースに `overflow-y-auto` が無い
  - `RiderSelector.tsx` のソースに `mobile-modal` が無い
- [ ] **Step 2:** `npx tsx --test tests/mobileControlPresentation.test.ts` → FAIL
- [ ] **Step 3:** 実装し、ファイルを削除する。
- [ ] **Step 4:** → PASS、続けて `npm test` で他テストの参照切れが無いことを確認
- [ ] **Step 5: Commit** `feat(viewer): route mobile rider change to the results tab and drop nested scroll`

### Task 5: RaceViewer のスマホ構成

**Files:**
- Modify: `components/RaceViewer.tsx`
- Modify: `lib/resultsPresentation.ts`（`classifyResultsPresentation` のスマホ側は `"mobile-tabs"` を返す。`"mobile-disclosure"` を削除）
- Test: `tests/resultsPresentation.test.ts`、`tests/resultsInteraction.test.ts`、`tests/raceViewerMobileTabs.test.ts`（新規、ソース検査＋純粋関数）

**Interfaces:**
- Consumes: Task 2 `RiderHeadlineCard`、Task 3 `MobileRaceTabBar` / `INITIAL_MOBILE_RACE_TAB` / `mobileRaceTabPanelId`、Task 4 `onRequestRiderChange`
- Produces:
  ```ts
  // lib/resultsPresentation.ts
  export type ResultsPresentation = "full" | "desktop-disclosure" | "mobile-tabs";
  ```

挙動（UI-DEVICE-1）:
- `const [mobileTab, setMobileTab] = useState<MobileRaceTab>(INITIAL_MOBILE_RACE_TAB)`。`isDesktop` が false のときだけ、`mobileTab` のパネルを 1 つ描画（`role="tabpanel"`、`id={mobileRaceTabPanelId(tab)}`）し、`<MobileRaceTabBar>` を描画、`<main>` に `has-mobile-race-tabbar` を付ける。
- 結果パネル: `RaceResultsTable`（`embedded={false}`）。
- グラフパネル: `RiderHeadlineCard`（注目選手と summary があるとき）→ `AnalysisControlDeck`（`onRequestRiderChange={() => changeMobileTab("results")}`）→ 既存の Alert / 修正メッセージ / `ChartTabs`。注目選手がいない・分析不可・周回なしの Alert には「結果から選手を選ぶ」ボタン（`min-h-11`、`changeMobileTab("results")`）を追加。スマホでは `browseRiderSelector` を出さない。
- まとめパネル: `SummaryCard`、`LapSummaryCard`、`LapDetailDisclosure`（注目選手と summary があるとき）。無いときはグラフパネルと同じ Alert＋ボタン。
- スマホでは「結果表を表示・N名」ボタン（`resultsAction`）と結果表の `Disclosure` を描画しない。
- 結果パネルで行を選んだら: `selectPrimaryRider` の後 `setMobileTab("graph")`、`window.scrollTo({ top: 0 })`。`resultsSelectionNavigationRef` による `scrollIntoView` はスマホでは行わない。
- タブ切り替え `changeMobileTab(next)`: `scrollPositionsRef.current[mobileTab] = window.scrollY` を保存してから `setMobileTab(next)`。`useLayoutEffect([mobileTab])` で保存値（無ければ 0）へ `window.scrollTo`。結果からの選手選択時は graph の保存値を 0 にする。
- フォーカス: スマホでは `focusCurrentAnalysisControl` の対象から `input` を外す（`isDesktop` を引数に取る）。カテゴリー変更時は今のタブに留まる（`mobileTab` を変えない）。
- PC（`isDesktop`）の描画は現状のまま。

- [ ] **Step 1: 失敗するテスト**
  - `classifyResultsPresentation(false, true) === "mobile-tabs"`、`(false, false) === "mobile-tabs"`、`(true, true) === "desktop-disclosure"`、`(true, false) === "full"`
  - ソース検査: `RaceViewer.tsx` が `MobileRaceTabBar` と `RiderHeadlineCard` と `INITIAL_MOBILE_RACE_TAB` を使い、`mobile-disclosure` と `data-mobile-results-disclosure` を含まない。「結果から選手を選ぶ」を含む。
  - ソース検査: `MobileRaceTabBar` の描画が `!isDesktop` 条件の内側にある（`isDesktop ? null : <MobileRaceTabBar` または同等）。
- [ ] **Step 2:** `npx tsx --test tests/resultsPresentation.test.ts tests/raceViewerMobileTabs.test.ts` → FAIL
- [ ] **Step 3:** 実装する。古い構成を前提にした既存テスト（`resultsInteraction` など）は、新しい観測可能な挙動に合わせて更新する。
- [ ] **Step 4:** `npm test` → 全件 PASS
- [ ] **Step 5: Commit** `feat(viewer): split the mobile race page into results, graph and summary tabs`

### Task 6: グラフ種別タブの見た目（VISUAL-1）

**Files:**
- Modify: `components/ChartTabs.tsx`（タブ列を下線型にする: コンテナ `border-b border-paper-line`、各タブ `flex-1 min-h-11 text-muted-foreground font-semibold`、選択中 `text-ink font-extrabold border-b-[3px] border-flag -mb-px`。背景の塗りは外す）
- Test: `tests/chartTabsStyle.test.ts`（新規、ソース検査）

**Ruling（計画時点）:** スマホのタブ文字は既存の短縮表記（順位 / 差 / 周回 / ラップ / 周回位）を残す。設計は「5 つとも同じ下線型・横スクロールなし・必要なら 12px」で、短縮表記なら 320px でも 12px 未満にせずに収まるため。PC は既存どおり正式名を出す。

- [ ] **Step 1: 失敗するテスト** — `ChartTabs.tsx` のソースに `border-b-[3px]` と `border-flag` があり、`overflow-x-auto` が無い。
- [ ] **Step 2:** → FAIL
- [ ] **Step 3:** 実装する。
- [ ] **Step 4:** → PASS
- [ ] **Step 5: Commit** `style(viewer): underline chart tabs (VISUAL-1)`

### Task 7: 確認と記録

- [ ] `npm test`・`npx tsc --noEmit`・`npm run lint`・`npm run build` がすべて通る。
- [ ] ローカル（`.claude/launch.json` の `viewer-dev`）で 320px / 390px / 1366px を確認する:
  - 初期表示がグラフタブ、テキスト入力にフォーカスが無い（`document.activeElement` を確認）
  - 結果タブで行をタップ → グラフタブで選手が切り替わり、先頭から表示
  - タブ往復でスクロール位置が戻る
  - 成績カード 3 枚・グラフ種別タブ 5 つが 1 行、`document.documentElement.scrollWidth <= innerWidth`
  - DNF 選手を選んだときのカード表示
  - 1366px で下部タブが無く、従来の PC 構成のまま
- [ ] `docs/DESIGN.md` の UI-DEVICE-1 Status に Phase 1 の結果を追記し、`docs/ARCHITECTURE.md` の該当箇所（スマホの構成・`MobileRiderPickerDialog` 廃止）を更新する。
- [ ] Commit `docs: record UI-DEVICE-1 phase 1 results`、`feature/ui-device-phase1` を push して Preview を発行する（本番マージはしない）。
