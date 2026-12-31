# AJOCC Lap Time Viewer — アーキテクチャ概要（引き継ぎ用）

作成: 2026-11-27（Claude Code への作業移行時の整理）。
仕様の正本は `docs/PRODUCT.md` / `docs/DESIGN.md` であり、本書は全体像を掴むための地図。

## 1. システム全体（2リポジトリ構成）

```mermaid
flowchart LR
  subgraph SRC["公式サイト"]
    CAL["cyclocross.jp/calendar<br/>開催日カレンダー"]
    DATA["data.cyclocross.jp<br/>大会・リザルトHTML"]
  end

  subgraph COL["02_ajocc-data-collector（GitHub: cyclocross-data-collector）"]
    CF["Cloudflare Worker<br/>毎時Cron"]
    GHA["GitHub Actions<br/>collect.yml / update-schedule.yml"]
    JSON[("リポジトリ内JSON<br/>meets.json / data/race-*.json<br/>rider-index.json / site-metadata.json")]
  end

  subgraph VIEW["01_ajocc-laptime-viewer（このリポジトリ）"]
    NEXT["Next.js 16 on Vercel"]
  end

  USER(["閲覧者ブラウザ"])
  BASIN["Basin<br/>フィードバック受付"]

  CAL -- "月次: race_days.json生成" --> GHA
  CF -- "開催日D0〜D+2のみ<br/>workflow_dispatch" --> GHA
  GHA -- "discover → collect<br/>(HTMLスクレイピング)" --> DATA
  GHA -- "bot commit" --> JSON
  JSON -- "GitHub Raw (HTTPS)" --> NEXT
  JSON -- "GitHub Raw (HTTPS)" --> USER
  USER <--> NEXT
  NEXT -- "POST (サーバー側)" --> BASIN
```

ポイント:

- **viewerはDBを持たない**。データはすべて collector リポジトリの JSON を GitHub Raw から読む（`lib/dataSource.ts` の `DATA_BASE_URL`）。
- **viewerはスクレイピングしない**。収集・整形・`rankAtLap` 再計算・最終周補完は collector の責務。
- データ更新は collector が commit した瞬間に反映される（viewer の再デプロイ不要）。
- 「最終更新」表示は `site-metadata.json` の `updatedAt`。

## 2. viewer 内部構成

```mermaid
flowchart TB
  subgraph Server["サーバー側（Vercel Functions / SSR）"]
    HOME["app/page.tsx<br/>/ : h1・説明文・metadata"]
    RACE["app/race/[meetId]/page.tsx<br/>大会存在確認 → notFound()"]
    SEO["sitemap.ts / robots.ts<br/>lib/seoMetadata.ts"]
    API1["app/api/riders/search・lookup<br/>選手横断検索・コード検索（lib/riderIndexCache.ts を共有）"]
    PAGES["rider/[riderId]・race/[meetId]/summary<br/>about・help・feed.xml・api/og"]
    API2["app/api/feedback<br/>検証 → Basinへ転送"]
  end

  subgraph Client["クライアント側（ブラウザ）"]
    HE["HomeExperience / MeetSelector<br/>RiderDiscovery"]
    RV["RaceViewer（大会ページの司令塔）"]
    RP["RiderProfile<br/>順位%の推移・対戦"]
    HOOKS["hooks/<br/>useMeetData / useRaceData<br/>useComparisonRiders"]
    CHARTS["チャート群（Recharts）<br/>RankBump / Gap / Pace / LapTime / LapTimeRank"]
    TABLE["RaceResultsTable / LapDetailTable<br/>SummaryCard 等"]
  end

  subgraph Lib["lib/（ロジックの中心・テスト対象）"]
    DS["dataSource.ts<br/>取得・shape検証・エラー種別"]
    DT["dataTransform.ts<br/>周回の意味論・ギャップ/ペース/順位計算"]
    URL["urlState.ts<br/>初回の ?category=&rider=… 読み取り・共有リンク"]
    PRES["*Presentation.ts / chart*.ts<br/>表示用整形・色・読み方ガイド"]
  end

  HOME --> HE
  RACE --> RV
  PAGES --> RP
  RP -- "fetch" --> API1
  PAGES --> DS
  HE --> HOOKS
  RV --> HOOKS
  RV --> URL
  HOOKS --> DS
  RV --> DT
  DT --> CHARTS
  DT --> TABLE
  PRES --> CHARTS
  HE -- "fetch" --> API1
  API1 --> DS
  RACE --> DS
  SEO --> DS
```

### データ取得の流れ（大会ページ）

1. サーバー: `fetchMeetById(meetId)` で `meets.json` を取得し、大会がなければ 404。
2. クライアント: `RaceViewer` が初回 URL の `category`（なければ先頭）からカテゴリーを決め、`useRaceData` で `data/race-{raceId}.json` を取得。
3. `dataSource.ts` が外部JSONの形を検証（不正なら `invalid-data`）。
4. `dataTransform.ts` が「有効チェックポイント」だけを使って各種系列を計算。欠損は補完しない。
5. 選手選択・比較範囲・タブは React の state で持ち、操作中は URL を書き換えない（UI-DEVICE-1）。初回だけクエリを読み取って `history.replaceState` で消す。共有は「共有」ボタンが `lib/shareLink.ts` でクエリ付きリンクを作る。表示状態は `sessionStorage` に覚え、同じタブの再読み込みや戻る操作で復元する（大会ページ: `lib/raceViewStorage.ts`、トップ: `lib/homeFilterStorage.ts`・`lib/homeViewStorage.ts`）。お気に入り選手は `localStorage`（`lib/favoriteRiders.ts`）。
6. 1024px 未満では、レース画面を下部タブ（結果 / グラフ / まとめ、`components/MobileRaceTabBar.tsx`）で切り替え、選んだタブのパネルだけを描画する。タブとタブごとのスクロール位置はメモリ上だけで持つ。選手の「変更」は結果タブへ移る（選手選択のシートは廃止）。1024px 以上では 2 カラムにし、左に sticky の結果表（`.race-desktop-results`、ヘッダーの高さは `--race-header-height` で追従）、右に分析を置く。行をクリックしても右側だけが切り替わり、ページはスクロールしない。比較範囲はグラフ種別タブ右端の `DesktopComparisonMenu`。
7. トップページの大会一覧は 40 件ずつ表示する（`lib/homeMeetList.ts`、表示件数は絞り込みごとに 40 件へ戻り、URL には保存しない）。スマホは絞り込みバーを上端に固定し、選手検索は 1 行のボタンにたたむ。PC は左に絞り込みと選手検索、右に一覧の 2 カラム。
8. 主な入力が指かどうか（`(pointer: coarse)`）は `hooks/useCoarsePointer.ts` で判定し、グラフの操作説明を「タップ」か「クリック」に出し分ける（`lib/inputWording.ts`）。読み込み中はレース画面が `components/RaceSkeleton.tsx`、トップが `HomeExperience` 内の骨組み表示。
9. 比較範囲はグラフ上の `ComparisonRangeBar`（±1 ±2 ±3 ±5 全員 指名）で常に選べ、指名は結果表の「＋比較」から（`lib/comparisonRange.ts`）。全員比較で 9 名以上のときは、遠い順位の選手を `background` 役割の灰色の線で描き、凡例・詳細・ツールチップには個別に出さない（`lib/comparisonBackground.ts`）。

### 主要ファイルの役割早見表

| 場所                                 | 役割                                                    | 触るときの注意                                |
| ------------------------------------ | ------------------------------------------------------- | --------------------------------------------- |
| `lib/types.ts`                       | `MeetEntry` / `RaceResult` / `Rider` / `LapRecord` 契約 | collector と互換性必須                        |
| `lib/dataSource.ts`                  | 取得URL・検証・`DataLoadError`                          | エラー種別4つを維持                           |
| `lib/dataTransform.ts`               | 周回・DNF・周回遅れの意味論                             | `AGENTS.md` の AJOCC data semantics が仕様    |
| `lib/urlState.ts`                    | 共有リンクのクエリ ⇔ 状態（初回読み取り・共有時の生成） | 既存キーの互換を壊さない                      |
| `components/RaceViewer.tsx`          | 大会ページ全体の状態管理                                | 大きい。変更は局所的に                        |
| `app/api/feedback` + `lib/feedback/` | フィードバック受付                                      | env `FEEDBACK_BASIN_ENDPOINT`（値は扱わない） |
| `tests/*.test.ts`                    | `tsx --test` の単体テスト                               | 挙動変更時は追加・更新                        |

## 3. 開発・デプロイの流れ（現状）

```mermaid
flowchart LR
  DEV["ローカル作業ツリー"] -- "vercel deploy --prod (CLI)" --> PROD["Vercel Production<br/>ajocc-laptime-viewer.vercel.app"]
  DEV -. "git push (遅れている)" .-> GH["GitHub: tai1729/cyclocross-viewer"]
```

- 本番は **ローカルから Vercel CLI で直接デプロイ**されている（`.vercelignore` があるのはそのため）。
- 2026-11-27 時点で、SEO-RESULT-1・LAP-RANK-1・不規則チェックポイント補正・公式カテゴリー優先の変更が **本番に出ているが未コミット**。さらに `main` は `origin/main` より 2 commit 先行（未push）。
- このため「git の最新 = 本番」ではない。

## 4. ルール・ドキュメントの置き場所

| ファイル | 用途 |
| --- | --- |
| `AGENTS.md` | プロジェクトルール。`CLAUDE.md` が `@AGENTS.md` で読み込む |
| `docs/PRODUCT.md` / `DESIGN.md` / `IMPLEMENTATION_PLAN.md` / `SPEC_AUDIT.md` | 仕様・設計・計画・監査の正本 |
| `docs/history/` | 過去の設計・レビュー資料（Codex時代の引き継ぎメモ、初期要件定義を含む） |
| `docs/user-testing/`、`docs/feedback/` など | テーマ別の過去資料・証跡 |

2026-11-27 に Codex 用の運用ファイル（`.codex/`、`.codex-loop/`、Autobuild テンプレート）を撤去し、Claude Code 運用に移行した。

## 5. 検証コマンド

```sh
npm test            # 238 tests（2026-11-27 時点で全通過）
npx tsc --noEmit    # 型チェック（通過）
npm run lint
npm run build
```
