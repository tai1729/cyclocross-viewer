# AJOCC Lap Time Viewer — Project Rules

このファイルは、このリポジトリ固有のルールを定義する（`CLAUDE.md` から読み込まれる）。

## ドキュメント

- `docs/ARCHITECTURE.md`: 全体像・データの流れ・主要ファイルの地図（最初に読む）
- `docs/PRODUCT.md`: 製品の長期的なSource of Truth
- `docs/DESIGN.md`: 機能ごとの設計記録（新しいものが上）
- `docs/IMPLEMENTATION_PLAN.md`: 実装計画
- `docs/SPEC_AUDIT.md`: 仕様監査の記録
- `docs/history/` と `docs/` 配下のサブディレクトリ（`user-testing/`、`feedback/` など）: 過去の設計・レビュー・調査資料。削除せず、現在の挙動の確認に参照する。

実装とドキュメントが食い違う場合は、暗黙に挙動を決めず、どちらが正しいかを確認してから進める。

## Project commands

専用の `typecheck` package scriptは存在しないため、TypeScript compilerを直接実行する。

| 用途        | コマンド           |
| ----------- | ------------------ |
| Install     | `npm ci`           |
| Development | `npm run dev`      |
| Test        | `npm test`         |
| Typecheck   | `npx tsc --noEmit` |
| Lint        | `npm run lint`     |
| Build       | `npm run build`    |

コード変更の完了前に、test・typecheck・lint・buildをすべて通す。

## Current architecture and data source

- Next.js 16 App Router、React 19、TypeScript、Tailwind CSS、shadcn/Base UI、Rechartsを使用するviewerである。
- `/` は `meets.json` をclient側で取得し、シーズン・シリーズで大会を絞り込む。
- `/race/[meetId]` はserver側で大会の存在を確認し、カテゴリー別race JSONの取得と選手・比較状態をclient側で管理する。
- データ取得境界と取得エラーは `lib/dataSource.ts`、周回の意味論と派生値は `lib/dataTransform.ts` に集約する。
- データは別repository `cyclocross-data-collector`（ローカル: `../02_ajocc-data-collector`）が生成する、GitHub Raw上の `meets.json` と `data/race-{raceId}.json` から取得する。viewerは収集・スクレイピングを行わない。
- 本番はVercel（`https://ajocc-laptime-viewer.vercel.app/`）。デプロイは利用者の確認を取ってから行う。

## AJOCC data semantics

- 有効チェックポイントは、正の整数 `lapNumber` と有限の `cumulativeTimeSec` / `rankAtLap` を持つ記録である。同一選手の同一 `lapNumber` が重複する場合、その周回は計算対象外とする。
- 単周タイムは `lapTimeSec > 0` で、1周目または直前周回の有効チェックポイントがある場合だけ利用する。欠損周回、不正値、選手終了後の値を補完しない。
- DNFの `finalPosition` は完走者の後ろに付く内部連番であり、公式順位として表示しない。
- `finished` でもleaderより最終周回が少ない選手は周回遅れとして扱い、DNFとは区別する。
- DNFの時間差は、leaderに同じ `lapNumber` のチェックポイントがある場合だけ「離脱時点の差」として計算する。
- 周回は実測点であり、順位はstep線、タイム系列はlinear線を使う。欠損をまたいでグラフを接続したり、未計測値を推定したりしない。

## Existing behavior and UI rules

- 大会一覧は開催日降順で表示する。シーズンを変更するとシリーズ選択を解除する。
- 大会のカテゴリーはupstreamの `order` 順で表示し、初期カテゴリーは先頭とする。カテゴリー変更時は注目選手を解除し、比較範囲を既定の `±2` に戻す。
- 大会ページの表示状態は同じタブの `sessionStorage` に覚え、URLは共有ボタンを押すまで変えない。共有リンクのクエリは保存した状態より優先する。
- 結果表から選手を選び、各chartを切り替えて比較する。比較範囲は最終順位の前後 `±1`〜`±5`（共有リンクの `±0` / `±4` も表示できる）、「全員」、結果表の「＋比較」で選ぶ最大8名の「指名」。「全員」は人数にかかわらず使え、9名以上では注目選手・指名・前後2名以内以外を細い灰色の線で描き、凡例・詳細・ツールチップには個別に出さない（COMPARE-2）。
- 通信失敗、不正データ、存在しない大会、周回なし・品質エラーの選手は、既存のloading/error/not-found/分析不可表示と再試行・一覧への復帰導線を維持する。
- 320px/390px級のモバイル幅を含む狭い画面で主要情報と操作を利用できるようにする。主要操作は原則44px相当、keyboard focusは視覚的に確認可能、状態を色だけで伝えない。既存の横スクロールに依存しない大会名・結果表のレイアウトを壊さない。
- ユーザー向けの変更では、loading・empty・error・success状態、長いラベル、モバイル表示を確認する。

## Compatibility and security boundaries

- 公開route `/`、`/race/[meetId]`、`/race/[meetId]/summary`、`/rider/[riderId]`（検索エンジンには載せない）、`/about`、`/help`、`/feed.xml`、upstreamの `MeetEntry` / `RaceResult` / `Rider` / `LapRecord` 契約、`not-found` / `network` / `http` / `invalid-data` のエラー種別を維持する。契約変更にはcollectorとの互換性確認が必要である。
- 外部JSONは信頼しない入力として扱う。`lib/dataSource.ts` のtop-level/rider shape checkと、`lib/dataTransform.ts` の利用時の値判定を維持し、値をHTMLとして直接挿入しない。
- 既存stackで解決できる課題に新しいproduction dependencyを追加しない。
- APIキー・トークン・`.env` などの秘密情報をコミット・出力しない。入力検証やセキュリティ制御を弱めない。

## 進め方

- 意味のあるアーキテクチャ変更や挙動変更は、先に `docs/DESIGN.md` に設計を書いてから実装する。
- 製品の意図が曖昧な場合は推測せず、確認する。
- 挙動を変えたらテストを追加・更新する（観測可能な挙動と退行に重点を置く）。
- 変更はタスクに集中させ、無関係なファイルやリポジトリ全体のフォーマットを変更しない。

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
