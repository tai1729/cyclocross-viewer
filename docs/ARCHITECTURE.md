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
    API1["app/api/riders/search<br/>選手横断検索（メモリキャッシュ）"]
    API2["app/api/feedback<br/>検証 → Basinへ転送"]
  end

  subgraph Client["クライアント側（ブラウザ）"]
    HE["HomeExperience / MeetSelector<br/>RiderDiscovery"]
    RV["RaceViewer（大会ページの司令塔）"]
    HOOKS["hooks/<br/>useMeetData / useRaceData<br/>useComparisonRiders"]
    CHARTS["チャート群（Recharts）<br/>RankBump / Gap / Pace / LapTime / LapTimeRank"]
    TABLE["RaceResultsTable / LapDetailTable<br/>SummaryCard 等"]
  end

  subgraph Lib["lib/（ロジックの中心・テスト対象）"]
    DS["dataSource.ts<br/>取得・shape検証・エラー種別"]
    DT["dataTransform.ts<br/>周回の意味論・ギャップ/ペース/順位計算"]
    URL["urlState.ts<br/>?cat=&rider=&tab=… の同期"]
    PRES["*Presentation.ts / chart*.ts<br/>表示用整形・色・読み方ガイド"]
  end

  HOME --> HE
  RACE --> RV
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
2. クライアント: `RaceViewer` が URL の `cat` からカテゴリーを決め、`useRaceData` で `data/race-{raceId}.json` を取得。
3. `dataSource.ts` が外部JSONの形を検証（不正なら `invalid-data`）。
4. `dataTransform.ts` が「有効チェックポイント」だけを使って各種系列を計算。欠損は補完しない。
5. 選手選択・比較範囲・タブは `urlState.ts` 経由で URL クエリに保存（共有可能）。

### 主要ファイルの役割早見表

| 場所                                 | 役割                                                    | 触るときの注意                                |
| ------------------------------------ | ------------------------------------------------------- | --------------------------------------------- |
| `lib/types.ts`                       | `MeetEntry` / `RaceResult` / `Rider` / `LapRecord` 契約 | collector と互換性必須                        |
| `lib/dataSource.ts`                  | 取得URL・検証・`DataLoadError`                          | エラー種別4つを維持                           |
| `lib/dataTransform.ts`               | 周回・DNF・周回遅れの意味論                             | `AGENTS.md` の AJOCC data semantics が仕様    |
| `lib/urlState.ts`                    | URL クエリ ⇔ 状態                                       | 既存キーの互換を壊さない                      |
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

## 4. エージェント運用ファイル（Codex 由来）

| ファイル                                        | 用途                                            | Claude Code での扱い                                                        |
| ----------------------------------------------- | ----------------------------------------------- | --------------------------------------------------------------------------- |
| `AGENTS.md`                                     | プロジェクトルール + Codex Autobuild プロトコル | `CLAUDE.md` が `@AGENTS.md` で読み込む。前半の project rules はそのまま有効 |
| `.codex/` (`config.toml`, `RECOVERY.md`, hooks) | Codex の compaction 復帰・/goal                 | Claude Code では使われない                                                  |
| `.codex-loop/`                                  | Codex のループ状態・Playwright 捕捉             | 使われない（gitignore 済み）                                                |
| `docs/DESIGN.md` 等 4文書                       | 変更ごとの設計→計画→監査                        | 大きな変更時は引き続きこの流れに乗せられる                                  |
| `docs/2026-*.md` 等                             | 履歴資産                                        | 削除・移動しない                                                            |

## 5. 検証コマンド

```sh
npm test            # 238 tests（2026-11-27 時点で全通過）
npx tsc --noEmit    # 型チェック（通過）
npm run lint
npm run build
```
