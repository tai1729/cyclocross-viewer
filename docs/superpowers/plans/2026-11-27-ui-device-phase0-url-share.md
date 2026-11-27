# UI-DEVICE-1 Phase 0 — Stop URL rewriting, add Share button — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** レース画面とトップページの表示状態を React の state だけで持つようにして、操作のたびに走っていた `router.push/replace`（RSC 取得で約 0.3 秒）をなくす。レース画面には共有ボタンを追加する。

**Architecture:** URL は最初の読み込み時に 1 回だけ読み取り（`lib/urlState.ts` の既存の parse / normalize をそのまま使う）、その後は `useState` で状態を持つ。読み取った後は `window.history.replaceState` でクエリを消す。共有リンクは既存の `serializeRaceUrlState` で組み立てる。トップの絞り込みは `sessionStorage` に保存して、戻ってきたときに復元する。

**Tech Stack:** Next.js 16 App Router（client component）、React 19、TypeScript、Tailwind、Base UI（既存 `components/ui/*`）、`node:test` + `tsx`。

**Spec:** `docs/DESIGN.md` → 「Device-optimized UI … (UI-DEVICE-1)」の「URL と共有」節と、受け入れ条件。

**Branch:** `feature/ui-device-phase0`（`main` から作る。push すると Vercel の Preview が自動で作られる。`main` へのマージは利用者の確認後）

## Global Constraints

- 新しい production dependency を追加しない。
- 公開 route `/`・`/race/[meetId]`、upstream の JSON 契約、エラー種別（`not-found` / `network` / `http` / `invalid-data`）は変えない。
- 既存の共有 URL のキー `category` / `rider` / `compare` / `fixed` / `tab` / `lap`（トップは `season` / `series`）を開くと、同じ状態が再現されること。
- 操作対象は 44px 相当、keyboard focus が見えること、状態を色だけで伝えないこと。320px 幅でも使えること。
- 共有パネルの「今の表示を含める」は**既定でオフ**。スマホ用の下部タブの状態はリンクに含めない（Phase 0 には下部タブ自体がまだない）。
- 完了前に `npm test`、`npx tsc --noEmit`、`npm run lint`、`npm run build` をすべて通す。
- `.env` を読まない、出力しない。

## Review Focus

1. **クエリ付きの共有 URL を開いたとき、race JSON の読み込みが終わる前に URL を消しても、状態が失われないこと。** state は最初の render で初期化するので、`replaceState` のタイミングに依存しない → Task 2 のテスト `initialRaceStateFromQuery` で固定する。
2. **`replaceState` の後に `useSearchParams` が空になっても、表示が初期状態に戻らないこと。** Next は native history と `useSearchParams` を同期するため、state を searchParams から再計算しない（Task 2 のソース検査テストで `useSearchParams` を初期化以外で使っていないことを確認する）。
3. **カテゴリーを変えた直後、既定の選手が自動選択されること**（今の `category-reset` の挙動）。URL を使わなくなっても、新しいカテゴリーの先頭の graphable rider が選ばれる → Task 2 のテスト。
4. **クリップボード API が使えない環境（http、権限拒否）。** 例外を投げずに、リンクを選択できるテキスト欄を出す → Task 3 のテスト。
5. **sessionStorage に壊れた値や古いシーズンが入っている場合。** 無視して既定値で表示する。存在しないシーズン・シリーズは既存の `normalizeHomeUrlState` で落とす → Task 4 のテスト。

---

### Task 1: 状態の更新関数と共有 URL の組み立て（pure functions）

**Files:**
- Modify: `lib/urlState.ts`（末尾に追加）
- Create: `lib/shareLink.ts`
- Test: `tests/urlState.test.ts`（追記）、`tests/shareLink.test.ts`（新規）

**Interfaces:**
- Produces:
  - `applyRaceStatePatch(state: RaceUrlState, patch: UrlStatePatch): RaceUrlState` — `patch` の各キーで上書きした新しい state を返す（`unknownParams` は空にする）。`updateRaceUrlQuery` と同じ意味論だが、文字列ではなく state を返す。
  - `buildRaceShareUrl(origin: string, meetId: string, state: RaceUrlState | null, includeView: boolean): string` — `includeView === false` または `state === null` なら `${origin}/race/${encodeURIComponent(meetId)}`。`true` なら `serializeRaceUrlState({ ...state, season: "", series: "", unknownParams: [] })` を `?` 付きで連結する（空なら `?` を付けない）。

- [ ] **Step 1: テストを書く**

```ts
test("applyRaceStatePatch overrides only patched keys", () => {
  const base = parseRaceUrlState("category=29158&rider=A&compare=2&tab=gap&lap=3");
  const next = applyRaceStatePatch(base, { tab: "lap", lap: null });
  assert.equal(next.tab, "lap");
  assert.equal(next.lap, null);
  assert.equal(next.rider, "A");
  assert.equal(next.category, "29158");
});

test("buildRaceShareUrl omits state when includeView is false", () => {
  const s = parseRaceUrlState("category=29158&rider=KNS-000-2505&tab=gap");
  assert.equal(buildRaceShareUrl("https://x.test", "KNS-267-004", s, false), "https://x.test/race/KNS-267-004");
});

test("buildRaceShareUrl includes analysis keys but not season/series", () => {
  const s = parseRaceUrlState("season=2026-27&series=関西&category=29158&rider=KNS-000-2505&tab=gap");
  const url = buildRaceShareUrl("https://x.test", "KNS-267-004", s, true);
  assert.equal(new URL(url).searchParams.get("tab"), "gap");
  assert.equal(new URL(url).searchParams.get("rider"), "KNS-000-2505");
  assert.equal(new URL(url).searchParams.has("season"), false);
});
```

- [ ] **Step 2: `npm test` を実行して、新しいテストが失敗することを確認する**（`applyRaceStatePatch is not a function` など）
- [ ] **Step 3: 上の 2 関数を実装する**
- [ ] **Step 4: `npm test` を実行して PASS を確認する**
- [ ] **Step 5: Commit** — `feat(viewer): add race state patch and share URL helpers`

---

### Task 2: RaceViewer を URL 駆動から state 駆動に切り替える

**Files:**
- Modify: `components/RaceViewer.tsx`（主に 231–690 行の状態・effect・ハンドラ）
- Modify: `lib/raceNavigation.ts`（`getRaceNavigationOptions` が不要になれば削除。`RaceNavigationAction` はフォーカス制御の分岐に使うなら残す）
- Create: `lib/raceInitialState.ts`
- Test: `tests/raceInitialState.test.ts`（新規）、`tests/resultsInteraction.test.ts` と `tests/ux3-7r2-navigation.test.ts` のソース検査を新しい構造に合わせて更新

**Interfaces:**
- Consumes: `applyRaceStatePatch`（Task 1）、既存の `parseRaceUrlState` / `normalizeRaceUrlState` / `getFirstGraphableRider`。
- Produces:
  - `initialRaceStateFromQuery(query: string): RaceUrlState` — `parseRaceUrlState(query)` に `season: "", series: ""` を入れて返す（戻り先の文脈は sessionStorage が担うため、Task 4）。
  - `RaceViewer` 内部: `const [requestedState, setRequestedState] = useState<RaceUrlState>(() => initialRaceStateFromQuery(searchParams.toString()))`。これまでの `urlState` を `requestedState` に置き換える。
  - 正規化後の状態 `normalizedRaceState: NormalizedRaceUrlState | null` を、共有ボタン（Task 3）に渡す。

- [ ] **Step 1: テストを書く**（`tests/raceInitialState.test.ts`）
  - `initialRaceStateFromQuery("category=29158&rider=A&tab=gap&lap=2&season=2026-27")` → `category === "29158"`、`rider === "A"`、`tab === "gap"`、`lap === 2`、`season === ""`。
  - ソース検査: `components/RaceViewer.tsx` に `router.push(` と `router.replace(` が含まれないこと。`window.history.replaceState(` が 1 回だけ含まれること。`useSearchParams()` の結果が `useState` の初期化関数の中でだけ使われていること（正規表現で `searchParams.toString()` の出現が 1 回）。
- [ ] **Step 2: `npm test` で失敗を確認する**
- [ ] **Step 3: RaceViewer を書き換える**
  - `pushRaceUrl(patch, action)` を `updateRaceState(patch, action)` に置き換える。中身は `setHoverState(null)`、`setRequestedState(s => applyRaceStatePatch(s, patch))`、フォーカス・スクロール制御用に `lastActionRef.current = action` を記録する。
  - 3 つの canonicalization effect（`router.replace` を呼ぶもの、元 344–444 行）を削除する。正規化は今までどおり `normalizeRaceUrlState(requestedState, …)` で導出し、表示はその結果を使う。
  - 既定の選手の自動選択: `requestedState.rider === ""`、race の読み込みが完了、`canAutoSelectDefaultRider(defaultRiderProvenanceRef.current)` のときに `setRequestedState(s => ({ ...s, rider: defaultRider.riderId }))` を 1 回だけ実行する。`changeCategory` は今までどおり provenance を `"category-reset"` にする。
  - popstate のリスナーと `isPopstateRef` / `isProgrammaticNavigationRef` / `isCanonicalizationRef` / `pendingCanonicalQueryRef` を削除する。フォーカス移動の effect は `queryString` の変化ではなく、`requestedState` の変化と `lastActionRef` で判定する。結果表から選んだときの分析領域へのスクロールと、カテゴリー変更時の trigger フォーカスは、今の挙動を維持する。
  - マウント時の effect で、`window.location.search !== ""` なら `window.history.replaceState(window.history.state, "", window.location.pathname)` を実行する。
  - `hoverState` の `queryString` キーは、`requestedState` を `serializeRaceUrlState` した文字列などの安定したキーに置き換える。
  - 「← 大会一覧」の `listHref` は `"/"` に固定する（`getRaceListHref` を削除し、関連テストも削除または更新）。
- [ ] **Step 4: `npm test`、`npx tsc --noEmit`、`npm run lint` を実行して PASS を確認する**
- [ ] **Step 5: 手動確認**（`npm run dev` の後、アプリ内ブラウザで確認するのではなく、push して Preview URL で確認する。ローカルの dev server はアプリ内ブラウザから開けないため）
  - `/race/KNS-267-004?category=29158&rider=KNS-000-4597&tab=gap&lap=3` を開く → E1・藤田選手・タイム差・3 周目が表示され、アドレスバーが `/race/KNS-267-004` になる。
  - グラフ種別タブを押す → DevTools の Network に `_rsc` が出ない。`performance` で計測し、押してから `aria-selected` が変わるまで 100ms 未満。
  - カテゴリーを変える → 新しいカテゴリーの先頭の選手が自動で選ばれる。
- [ ] **Step 6: Commit** — `perf(viewer): keep race view state in React state instead of the URL`

---

### Task 3: 共有ボタンとパネル

**Files:**
- Create: `components/ShareRaceLink.tsx`
- Modify: `components/RaceHeader.tsx`（ヘッダー右側に配置。props に `shareAction?: ReactNode` を追加）、`components/RaceViewer.tsx`（`ShareRaceLink` を渡す）
- Test: `tests/shareRaceLink.test.ts`（新規）

**Interfaces:**
- Consumes: `buildRaceShareUrl`（Task 1）、Task 2 の `normalizedRaceState`。
- Produces: `ShareRaceLink({ meetId, state }: { meetId: string; state: RaceUrlState | null })`。

挙動（spec の値そのまま）:
- 「共有」ボタン（`min-h-11`）を押すとパネルを開く。パネルは Base UI の Popover（PC）または Dialog（`<1024px` では下からのシート）で作る。新しい依存は追加しない（`@base-ui/react` は導入済み）。
- 中身: チェックボックス「今の表示を含める」（**既定オフ**）、生成されたリンクの読み取り専用テキスト欄、「リンクをコピー」ボタン。`navigator.share` が関数として存在するときだけ「共有…」ボタンを出す。
- コピー成功時は「コピーしました」をテキストで表示する（`aria-live="polite"`）。`navigator.clipboard?.writeText` が無い、または reject したときは「コピーできませんでした。リンクを選択してコピーしてください」を表示し、テキスト欄を選択状態にする。
- パネルを開いたときにテキスト欄へフォーカスしない（キーボードを出さない）。初期フォーカスはチェックボックス。

- [ ] **Step 1: テストを書く**（`renderToStaticMarkup` でパネルを開いた状態を描画できるよう、中身を `ShareRaceLinkPanel({ url, includeView, onIncludeViewChange, status, canNativeShare })` という表示用コンポーネントに分ける）
  - 既定の描画でチェックボックスが `checked` でないこと。
  - `canNativeShare=false` で「共有…」が出ないこと、`true` で出ること。
  - `status="copied"` で「コピーしました」、`status="failed"` で「コピーできませんでした」の文言が出ること。
  - テキスト欄に `autofocus` 属性がないこと。
- [ ] **Step 2: `npm test` で失敗を確認する**
- [ ] **Step 3: `ShareRaceLink` / `ShareRaceLinkPanel` を実装し、`RaceHeader` に配置する**
- [ ] **Step 4: `npm test`、`npx tsc --noEmit`、`npm run lint` で PASS を確認する**
- [ ] **Step 5: Commit** — `feat(viewer): add share link panel to race header`

---

### Task 4: トップページの絞り込みを state + sessionStorage にする

**Files:**
- Modify: `components/MeetSelector.tsx`
- Create: `lib/homeFilterStorage.ts`
- Test: `tests/homeFilterStorage.test.ts`（新規）、`tests/ux3-7r3-home.test.ts`（9–10 行目の `router.replace` / `router.push` の検査を新しい構造に更新）

**Interfaces:**
- Produces:
  - `HOME_FILTER_STORAGE_KEY = "ajocc:home-filter"`
  - `readHomeFilter(storage: Pick<Storage, "getItem"> | null): { season: string; series: string } | null` — JSON として読めない、または `season` / `series` が文字列でない値は `null`。
  - `writeHomeFilter(storage: Pick<Storage, "setItem"> | null, value: { season: string; series: string }): void` — 例外（容量超過、プライベートモード）は握りつぶす。

挙動:
- 初期値の決め方: URL に `season` か `series` があればそれを使い、`replaceState` でクエリを消す。なければ `readHomeFilter(sessionStorage)`。どちらもなければ空。最後に既存の `normalizeHomeUrlState` で、存在しないシーズン・シリーズを落とす。
- シーズンを変えるとシリーズを解除する（既存ルール）。変更のたびに `writeHomeFilter` する。`router.push` / `router.replace` は使わない。

- [ ] **Step 1: テストを書く**
  - `readHomeFilter` が `"{bad"`、`'{"season":1}'`、`null` で `null` を返し、`'{"season":"2026-27","series":"関西"}'` でその値を返す。
  - `writeHomeFilter` が `setItem` の例外を投げても例外を外に出さない。
  - ソース検査: `MeetSelector.tsx` に `router.push(` / `router.replace(` が含まれない。
- [ ] **Step 2: `npm test` で失敗を確認する**
- [ ] **Step 3: 実装する**
- [ ] **Step 4: `npm test`、`npx tsc --noEmit`、`npm run lint` で PASS を確認する**
- [ ] **Step 5: Commit** — `perf(viewer): keep home filters in state and session storage`

---

### Task 5: 仕上げの検証とドキュメント

**Files:**
- Modify: `docs/DESIGN.md`（UI-DEVICE-1 の Status に Phase 0 の実施結果を追記）、`docs/ARCHITECTURE.md`（「URL 同期」の記述があれば、初回だけ読み取る方式に更新）、`AGENTS.md`（URL 状態の記述があれば更新）

- [ ] **Step 1: `npm test`、`npx tsc --noEmit`、`npm run lint`、`npm run build`、`git diff --check` をすべて実行し、PASS を確認する**
- [ ] **Step 2: `git push -u origin feature/ui-device-phase0` で Preview を作り、Preview URL で次を確認する**（アプリ内ブラウザ、375px と 1366px）
  - クエリ付き URL での再現と、アドレスバーのクリア
  - タブ切り替えで `_rsc` 通信がなく、100ms 未満で反応すること
  - 共有パネル: 既定オフでクエリなしのリンクになること。オンでクエリ付きのリンクになり、そのリンクを開くと同じ表示になること
  - トップで「関西」に絞り込む → 大会を開く → 「← 大会一覧」で戻る → 絞り込みが残っていること。ブラウザの戻るでも同じ
  - loading / error / not-found の表示と、再試行・一覧へ戻る導線が残っていること
- [ ] **Step 3: ドキュメントを更新して Commit** — `docs: record UI-DEVICE-1 phase 0 results`
- [ ] **Step 4: 利用者にスマホ実機での Preview 確認を依頼する。`main` へのマージは利用者の承認後に行う**
