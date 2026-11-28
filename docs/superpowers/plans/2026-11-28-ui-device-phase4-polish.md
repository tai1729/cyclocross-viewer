# UI-DEVICE-1 Phase 4: 仕上げ Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** UI-DEVICE-1「共通の変更」の残り（入力方法に合わせた文言、タッチ端末での選択肢の高さ、押したときの反応と短いフェード、画面構成に合った読み込み中の骨組み表示）を入れる。

**Architecture:** 入力方法は `(pointer: coarse)` を `useSyncExternalStore` で読む小さなフック `useCoarsePointer`（サーバーでは `false`）で判定し、文言は `lib/inputWording.ts` の純粋関数で返す。高さは Tailwind v4 の `pointer-coarse:` バリアントで CSS だけで切り替える。フェードは導入済みの `tw-animate-css`（`animate-in fade-in`）と `motion-reduce:animate-none`。骨組み表示は `components/RaceSkeleton.tsx` と既存の `Skeleton` で作る。

**Tech Stack:** Next.js 16、React 19、TypeScript、Tailwind v4、tw-animate-css（導入済み）、`node:test` + `tsx`。

**Spec:** `docs/DESIGN.md` UI-DEVICE-1「共通の変更」「進め方 4」。

**ブランチ:** `feature/ui-device-phase3` の先端から `feature/ui-device-phase4` を作る。本番マージは利用者の承認後。

## Global Constraints

- 新しい production dependency を追加しない。改行は LF（Windows の Python は `newline=""`）。
- 読み込み中は `role="status"` と読み上げ用の文（「リザルトを読み込み中…」「大会一覧を読み込み中…」）を残す。エラー・not-found・分析不可の表示と、再試行・一覧へ戻る導線は変えない。
- `prefers-reduced-motion: reduce` では動きを止める。
- サーバー描画とクライアントの最初の描画で文言が食い違わないようにする（最初は「クリック」側を出し、マウントしてから入れ替える）。
- 完了前に `npm test`・`npx tsc --noEmit`・`npm run lint`・`npm run build` をすべて通す。

## Review Focus

1. マウスとタッチの両方がある端末（タッチ PC）: `pointer: coarse` は主な入力で決まるので、マウスが主なら「クリック」表記のまま（Task 1 のテストで判定関数の入力と出力を固定）。
2. 骨組み表示から本表示に切り替わるときの大きなずれ: 骨組みの高さを本表示の主な部品の高さに近づける（Task 4 のブラウザ確認）。
3. フェード中のタブの連打: アニメーションが積み重ならず、最後のタブの内容だけが表示される（Task 3 のブラウザ確認。`key` でパネルを付け替える）。
4. `pointer-coarse:` で高くした選択肢が、選択肢の多いカテゴリー（20 件以上）でも画面内で選べる（ポップアップのスクロールは Base UI のまま）（Task 2 のブラウザ確認）。
5. 動きを減らす設定の端末: フェードが無く、すぐに切り替わる（Task 3 のテストでクラスを確認）。

---

### Task 1: 入力方法に合わせた文言

**Files:**
- Create: `lib/inputWording.ts`、`hooks/useCoarsePointer.ts`
- Modify: `components/ChartTabs.tsx`（`CHART_INTERACTION_HINT` を置き換え）、`components/ChartDetailPanel.tsx`（「クリックで詳細」）
- Test: `tests/inputWording.test.ts`

**Interfaces:**
```ts
export function getChartInteractionHint(coarsePointer: boolean): string;
export function getDetailToggleHint(coarsePointer: boolean): string; // "タップで詳細" / "クリックで詳細"
export function useCoarsePointer(): boolean; // サーバーでは false
```
文言:
- タッチ: 「グラフの点をタップするか、周回セレクターで周回を固定すると、各選手の値を確認できます。」
- マウス: 既存の「グラフの点をクリックするか、周回セレクターで周回を固定すると、各選手の値を確認できます。ホバーは一時表示です。」

- [ ] **Step 1: 失敗するテスト** — 2 つの関数の true / false の出力が上の文言と一致する。`useCoarsePointer.ts` のソースに `(pointer: coarse)` と、サーバー側スナップショット `() => false` がある。`ChartTabs.tsx` と `ChartDetailPanel.tsx` に「クリックで詳細」「ホバーは一時表示です」の直書きが残っていない。
- [ ] **Step 2:** `npx tsx --test tests/inputWording.test.ts` → FAIL
- [ ] **Step 3:** 実装する。
- [ ] **Step 4:** → PASS、`npm test` で既存の文言テストを確認（直書きを前提にしたものは関数の出力に合わせて更新）
- [ ] **Step 5: Commit** `feat(viewer): word chart hints for touch or mouse input`

### Task 2: タッチ端末での選択肢の高さ

**Files:**
- Modify: `components/ui/select.tsx`（`SelectItem` に `pointer-coarse:min-h-11`）
- Test: `tests/selectTouchTarget.test.ts`

- [ ] **Step 1: 失敗するテスト** — `components/ui/select.tsx` の `SelectItem` の class に `pointer-coarse:min-h-11` がある。
- [ ] **Step 2:** → FAIL
- [ ] **Step 3:** 実装する（全ての Select の選択肢に効く。カテゴリー以外のシーズン・シリーズにも効くのは望ましい副作用として扱う）。
- [ ] **Step 4:** → PASS
- [ ] **Step 5: Commit** `style(viewer): taller select options on touch screens`

### Task 3: 押したときの反応と短いフェード

**Files:**
- Modify: `components/RaceViewer.tsx`（スマホのタブパネルに `key={mobileTab}` と `animate-in fade-in duration-150 motion-reduce:animate-none`）
- Modify: `components/ChartTabs.tsx`（`TabsTrigger` に `active:bg-muted/60`、グラフの `TabsContent` に同じフェード）
- Modify: `components/MobileRaceTabBar.tsx`（すでに `active:bg-muted` があれば変更なし）
- Test: `tests/motionAndPress.test.ts`

- [ ] **Step 1: 失敗するテスト** — `RaceViewer.tsx` に `key={mobileTab}` と `animate-in fade-in` と `motion-reduce:animate-none`、`ChartTabs.tsx` の `TabsTrigger` に `active:` と、`TabsContent` に `motion-reduce:animate-none`。
- [ ] **Step 2:** → FAIL
- [ ] **Step 3:** 実装する。
- [ ] **Step 4:** → PASS
- [ ] **Step 5: Commit** `style(viewer): press feedback and short fades that respect reduced motion`

### Task 4: 読み込み中の骨組み表示

**Files:**
- Create: `components/RaceSkeleton.tsx`
- Modify: `components/RaceViewer.tsx`（`isLoading` の表示）、`app/race/[meetId]/page.tsx`（`Suspense` の fallback）、`components/HomeExperience.tsx`（新しいトップの構成に合わせた骨組み）
- Test: `tests/skeletons.test.ts`

**Interfaces:** `export function RaceSkeleton(): JSX.Element` — `role="status"`、`<span className="sr-only">リザルトを読み込み中…</span>`。スマホ（`lg:hidden`）: 選手カード・成績カード 3 枚・グラフの枠。PC（`hidden lg:grid`、2 カラム）: 左に結果表の行 8 本、右に選手カード・グラフの枠。

トップの骨組み: スマホは絞り込みのピル 2 つ＋一覧の行 6 本、PC は左カラムのカード 2 枚＋右の一覧の行。`role="status"` と「大会一覧を読み込み中…」は残す。

- [ ] **Step 1: 失敗するテスト** — `RaceSkeleton` をレンダーすると `role="status"`、「リザルトを読み込み中…」、`grid-cols-3`（成績カード）、`lg:grid` がある。`RaceViewer.tsx` と `app/race/[meetId]/page.tsx` が `<RaceSkeleton` を使う。`HomeExperience.tsx` の読み込み中が「大会一覧を読み込み中…」を残し、`lg:grid-cols-[280px_minmax(0,1fr)]` を含む。
- [ ] **Step 2:** → FAIL
- [ ] **Step 3:** 実装する。
- [ ] **Step 4:** `npm test` → PASS
- [ ] **Step 5: Commit** `feat(viewer): layout-shaped loading skeletons`

### Task 5: 確認・レビュー・記録

- [ ] `npm test`・`npx tsc --noEmit`・`npm run lint`・`npm run build` が通る。
- [ ] ローカルで 390px（タッチのエミュレーション）と 1366px を確認: 文言の切り替え、選択肢の高さ、タブのフェード、骨組み表示（ネットワークを遅くして確認）、`scrollWidth <= innerWidth`。
- [ ] 最上位モデルのレビュー担当で全体レビュー。重要以上は TDD で修正。
- [ ] `docs/DESIGN.md` の UI-DEVICE-1 Status を「全段階を実装」に更新し、`docs/ARCHITECTURE.md` を更新。
- [ ] Commit `docs: record UI-DEVICE-1 phase 4 results`、`feature/ui-device-phase4` を push（本番マージはしない）。
