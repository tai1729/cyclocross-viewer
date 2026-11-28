# UI-DEVICE-1 Phase 2: PC のレース画面（2 カラム）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 1024px 以上のレース画面を「左: 固定の結果表 / 右: 分析」の 2 カラムにし、行クリックで右側だけを切り替える。VISUAL-1 の PC 向け要素（選手カード、選択行の帯、「比較」タグ、タブ列右端の比較範囲）を載せる。

**Architecture:** `RaceViewer` の `isDesktop` 分岐を 2 カラムに置き換える。結果表の開閉（`desktop-disclosure`）と「結果表を表示・N名」ボタンは廃止する。左カラムは `sticky` で、高さは「画面の高さ − sticky ヘッダーの高さ」。ヘッダーの高さは `ResizeObserver` で測って CSS 変数 `--race-header-height` に入れる。比較範囲は `ChartTabs` に足す `tabsAccessory` スロットへ、新しい `DesktopComparisonMenu`（`<details>` のドロップダウン）として置く。スマホ（<1024px）の構成は変えない。

**Tech Stack:** Next.js 16、React 19、TypeScript、Tailwind、`node:test` + `tsx`、`renderToStaticMarkup`。

**Spec:** `docs/DESIGN.md` の UI-DEVICE-1「PC（≥1024px）のレース画面」と VISUAL-1「レース画面」（結果表・グラフ種別タブ・選手カード）。

**ブランチ:** `feature/ui-device-phase1` の先端から `feature/ui-device-phase2` を作る。本番マージは利用者の承認後。

## Global Constraints

- 切り替え基準は 1024px。1024px 未満の挙動・見た目は変えない。
- 行をクリックしても `window.scrollY` を変えない（`scrollIntoView` と、`preventScroll` なしのフォーカス移動をしない）。
- PC では結果表の中だけのスクロールを許可する（設計どおり）。右カラムに独立したスクロールは作らない。
- キーボード操作（Tab、Enter / Space で選択）を維持する。選択・比較の状態は色だけで伝えない。
- 新しい production dependency を追加しない。改行コードは LF（Windows の Python で書くときは `newline=""` を使う）。
- 完了前に `npm test`・`npx tsc --noEmit`・`npm run lint`・`npm run build` をすべて通す。

## Review Focus

1. 選手が多いカテゴリー（80 名以上）: 左カラムの中だけがスクロールし、選択中の行が見える位置にある。初回表示で選択行が見えない場合は、表の中だけをスクロールして見せる（ページはスクロールしない）（Task 2 のブラウザ確認）。
2. ヘッダーが 2 行に折り返す長い大会名: `--race-header-height` が追従し、左カラムの上端がヘッダーに隠れない（Task 2 のブラウザ確認）。
3. 比較メニューを開いたまま別の選手をクリック: メニューは閉じ、比較設定は保たれる（Task 3 のテスト）。
4. 1024px ちょうど〜1279px の狭い PC 幅: 右カラムのグラフと成績カードが潰れない（左カラムは 340px まで縮める）（Task 2 のブラウザ確認）。
5. スマホ幅に戻したとき: 下部タブ構成に戻り、PC 用の sticky や CSS 変数が影響しない（Task 2 のテスト: 2 カラムの class は `lg:` 接頭辞か `isDesktop` 分岐の中だけ）。

---

### Task 1: 結果表の選択行の帯と「比較」タグ

**Files:**
- Modify: `components/RaceResultsTable.tsx`
- Test: `tests/resultsTableDiscovery.test.ts`

**Interfaces:**
- Produces: `RaceResultsTable` に `comparisonRiderIds?: readonly string[]`（既定 `[]`）。

規則: 選択中の行は `bg-flag-soft` と左端 3px の `flag` の帯（`shadow-[inset_3px_0_0_var(--color-flag)]` を先頭セルに）。`comparisonRiderIds` に含まれ、選択中でない選手は、名前の後ろに枠線つきの小さなタグ「比較」（`text-accent-bar border-accent-bar`）。

- [ ] **Step 1: 失敗するテスト** — 2 名のレースで `selectedRiderId: "a"`、`comparisonRiderIds: ["b"]` をレンダーし、選択行に `bg-flag-soft` と `inset_3px_0_0`、`b` の行に `>比較<` があり、`a` の行には無い。
- [ ] **Step 2:** `npx tsx --test tests/resultsTableDiscovery.test.ts` → FAIL
- [ ] **Step 3:** 実装する。
- [ ] **Step 4:** → PASS
- [ ] **Step 5: Commit** `feat(viewer): mark selected and compared riders in the results table (VISUAL-1)`

### Task 2: PC の 2 カラム構成

**Files:**
- Modify: `components/RaceViewer.tsx`
- Modify: `components/RaceHeader.tsx`（`headerRef?: Ref<HTMLElement>` を受け取り `<header>` に付ける）
- Modify: `lib/resultsPresentation.ts`（`ResultsPresentation = "desktop-columns" | "mobile-tabs"`。`getResultsDisclosureOpen` は削除）
- Modify: `lib/resultsInteraction.ts`（`shouldRevealAnalysisRegion` / `isResultsRiderSelectionNavigation` が使われなくなれば削除）
- Modify: `app/globals.css`（`.race-desktop-results` の sticky 指定）
- Test: `tests/resultsPresentation.test.ts`、`tests/resultsInteraction.test.ts`、`tests/ux3-7r2-navigation.test.ts`、`tests/raceViewerDesktopColumns.test.ts`（新規）

**Interfaces:**
- Consumes: Task 1 `comparisonRiderIds`、Phase 1 の `RiderHeadlineCard`
- Produces: `classifyResultsPresentation(isDesktop: boolean): ResultsPresentation`

挙動:
- `isDesktop` のとき `<div className="grid grid-cols-[minmax(340px,400px)_minmax(0,1fr)] gap-4 xl:grid-cols-[420px_minmax(0,1fr)]">`。
  - 左: `<aside aria-label="レース結果" className="race-desktop-results">` に `RaceResultsTable`（`embedded={false}`、`comparisonRiderIds={comparisonRiders.map(r => r.riderId)}`）。`.race-desktop-results { position: sticky; top: calc(var(--race-header-height, 0px) + 0.75rem); max-height: calc(100dvh - var(--race-header-height, 0px) - 1.5rem); overflow-y: auto; overscroll-behavior: contain; }`
  - 右: 既存の分析 `section`（`ANALYSIS_REGION_ID`）。先頭に `RiderHeadlineCard`（summary があるとき）、その下に `AnalysisControlDeck`、グラフ、まとめ（`SummaryCard`・`LapSummaryCard`）、ラップ詳細。注目選手がいないときは既存の `RiderSelector`（browse）と Alert。
- 「結果表を表示・N名」ボタン（`resultsAction`）、`activeDesktopResultsDisclosure`、`desktopResultsOpen` / `desktopResultsRef` / `shouldRevealResultsRef` と、`resultsSelectionNavigationRef` による `scrollIntoView` を削除する。`selectRiderFromResults` は PC では `selectPrimaryRider` だけを呼ぶ。行のボタンにフォーカスが残るので、フォーカス移動はしない（`lastActionRef` の効果で PC かつ `rider` 操作のときは何もしない）。
- `RaceViewer` で `headerRef` の高さを `ResizeObserver` で測り、`document.documentElement.style.setProperty("--race-header-height", \`${height}px\`)`。アンマウント時に削除。
- 初回表示とカテゴリー変更時、選択行が左カラムの表示範囲外なら、左カラムの `scrollTop` だけを調整して見せる（`element.scrollIntoView` は使わない）。

- [ ] **Step 1: 失敗するテスト**
  - `classifyResultsPresentation(true) === "desktop-columns"`、`(false) === "mobile-tabs"`
  - ソース検査（`raceViewerDesktopColumns.test.ts`）: `RaceViewer.tsx` が `race-desktop-results` と `--race-header-height` と `comparisonRiderIds=` を含み、`scrollIntoView`・`desktopResultsOpen`・`active-results-disclosure-desktop`・`getResultsDisclosureLabel` を含まない
  - `RaceHeader` に `headerRef` を渡すと `<header` に付く（`createRef` を渡してレンダー後の型エラーが無いこと＋ソース検査 `ref={headerRef}`）
  - 既存テストのうち、PC の開閉式結果表を前提にしたもの（`ux3-7r2` の「Desktop results reveal…」、`resultsInteraction` の `getResultsDisclosureOpen`）は新しい挙動（2 カラム・スクロールしない）に置き換える
- [ ] **Step 2:** `npx tsx --test tests/resultsPresentation.test.ts tests/raceViewerDesktopColumns.test.ts` → FAIL
- [ ] **Step 3:** 実装する。
- [ ] **Step 4:** `npm test` → 全件 PASS
- [ ] **Step 5: Commit** `feat(viewer): two-column desktop race page with a sticky results table`

### Task 3: 比較範囲をグラフ種別タブの右端へ（PC）

**Files:**
- Create: `components/DesktopComparisonMenu.tsx`
- Modify: `components/ChartTabs.tsx`（`tabsAccessory?: ReactNode` を追加し、`lg` 以上で `TabsList` と同じ行の右端に置く）
- Modify: `components/AnalysisControlDeck.tsx`（PC では比較の Disclosure を出さない。スマホの `MobileComparisonDisclosure` はそのまま）
- Modify: `components/RaceViewer.tsx`（PC のとき `tabsAccessory={<DesktopComparisonMenu … />}` を渡す）
- Test: `tests/desktopComparisonMenu.test.ts`（新規）、`tests/analysisControlDeck.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export function DesktopComparisonMenu(props: {
    mode: ComparisonMode; displayedCount: number; totalRiderCount: number; pinnedCount: number;
    riders: Rider[]; primaryRiderId: string | null; pinnedRiderIds: readonly string[];
    closeKey: string;
    onChange: (mode: ComparisonMode) => void; onAdd: (id: string) => void; onRemove: (id: string) => void;
  }): JSX.Element;
  ```
- `<details className="relative">`。`<summary>` は「比較範囲 ±2・現在3名 ▾」（`min-h-8`、文字あり）。中身は `absolute right-0 z-20 mt-1 w-[22rem] rounded-lg border bg-card p-3 shadow-lg` に既存の `ComparisonAdjuster` と（`pinned` のとき）`ComparisonRiderPicker`。`closeKey`（注目選手 ID）が変わったら閉じる。Escape で閉じて summary にフォーカスを戻す。外側クリックで閉じる。

- [ ] **Step 1: 失敗するテスト**
  - `DesktopComparisonMenu` をレンダーすると summary に `比較範囲` と `±2・現在3名` があり、`ComparisonAdjuster` の内容（`比較する選手` の操作）を含む
  - ソース検査: `closeKey` の変化で `open` を false にする処理と、`Escape` の処理がある
  - `AnalysisControlDeck` を `isDesktop: true` でレンダーすると `data-desktop-comparison-disclosure` が無い。`isDesktop: false` では `data-mobile-comparison-disclosure` がある
  - `ChartTabs` に `tabsAccessory` を渡すとその要素が出力に含まれる
- [ ] **Step 2:** → FAIL
- [ ] **Step 3:** 実装する。
- [ ] **Step 4:** `npm test` → PASS
- [ ] **Step 5: Commit** `feat(viewer): move the desktop comparison range next to the chart tabs (VISUAL-1)`

### Task 4: 確認・レビュー・記録

- [ ] `npm test`・`npx tsc --noEmit`・`npm run lint`・`npm run build` がすべて通る。
- [ ] ローカルで 1024px / 1366px / 1920px と 390px を確認: 行クリックで `scrollY` が変わらない、左カラムだけがスクロールする、長い大会名でも左カラムがヘッダーに隠れない、比較メニューの開閉、スマホ構成が変わらない、`scrollWidth <= innerWidth`。
- [ ] 最上位モデルのレビュー担当で全体レビュー。重要以上の指摘は TDD で修正。
- [ ] `docs/DESIGN.md` の UI-DEVICE-1 Status と `docs/ARCHITECTURE.md` を更新。
- [ ] Commit `docs: record UI-DEVICE-1 phase 2 results`、`feature/ui-device-phase2` を push（本番マージはしない）。
