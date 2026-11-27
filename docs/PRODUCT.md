# AJOCC Lap Time Viewer — Product Source of Truth

## Current release status

- Status: `PUBLIC RELEASED`.
- Release stage: `PRODUCTION`.
- Public release date: 2026-09-12.
- The public production URL is `https://ajocc-laptime-viewer.vercel.app/`.
- The public release cut is tagged `v1.0.0` at
  `a6e1a8ae0230733e6e158c05e4e6bb2cbdc93ad3`.
- The verified production source commit for that release cut is the same
  `a6e1a8ae0230733e6e158c05e4e6bb2cbdc93ad3`.
- The verified Vercel production deployment is READY:
  `dpl_FBBErhvCKhrD5eYM1rxjc1hhniLT`.
- The public release includes the three-season historical data expansion and
  the current production race, results, analysis, chart, comparison, filter,
  and rider-first search flows.
- The home page also reports the collector's last successful run time when the
  additive site metadata artifact is available, including runs that found no
  new public race data. Missing metadata does not block the meet list and is
  shown as an unknown update time.
- External human pre-release participation was not completed because of
  participant availability; it is not a release blocker. Post-release usage
  and feedback are the next validation source.
- Phase 1 blockers are zero. Phase 2 Slice 4 lap detail and summary is
  complete, Phase 2 Slice 7 URL synchronization is complete, and Phase 2 Slice
  8 provenance/freshness metadata is complete and released from the reviewed
  working tree.
- Phase 3-1 chart-default spike is complete. The initial chart remains
  `順位`. RACE-STORY-1 adds a bounded race-level narrative derived solely
  from the selected rider's and nearby riders' valid recorded laps; it does
  not add cross-race history or incident inference.

## IRREGULAR-LAP-1 current behavior — automatic checkpoint correction

The viewer automatically checks race checkpoints for clear lap-time outliers.
It uses the median of positive valid single-lap times as the typical-lap
reference. The first checkpoint at lap 2 or later is cumulative evidence and
is excluded. Only a duration below one quarter or above 1.75 times that
reference is a candidate. The candidate is corrected only when its cumulative time uniquely
matches the adjacent lap's field median, the rider's full checkpoint sequence
supports that one-lap mapping, and the transformed sequence remains strictly
increasing. A tiny duplicate-like record is removed from derived analysis only
when its cumulative increment is also extreme and later checkpoints align one
lap earlier. An ambiguous or unsupported candidate stays as recorded.

This detects the current irregularity in category race `28320`: 麻生 裕也
(`CCH-178-0055`, final position 2) has an initial aggregate checkpoint aligned
to race lap 2; 谷田 映広 (`KNS-000-4686`, final position 3) has a tiny
duplicate-like checkpoint removed and later records aligned one lap earlier.
The detector is race- and rider-agnostic and applies the same criteria to
other races without adding IDs to an exception list.

Aligned checkpoints feed rank and gap charts, chart details, lap and pace
charts, lap details, lap-time summaries, and race-story analysis. For a race
with a confirmed correction, derived checkpoint ranks are recalculated across
all riders by cumulative time at each aligned lap; gap comparisons use
cumulative times only at matching aligned laps. Only the rider with the
irregular record has its checkpoint sequence adjusted. Official final
positions, result rows, raw collector JSON, and the collector contract remain
unchanged. No values are transferred between riders. Missing, invalid, or
unmatched values are not filled in.

For a rider whose checkpoint sequence is corrected, lap-time and pace analysis
uses aligned lap 3 onward. Earlier aligned cumulative checkpoints remain
available to rank and gap analysis, but an aggregate or duplicate interval is
not displayed as a measured single-lap time.

## LAP-RANK-1 current behavior — per-lap lap-time ranking chart

The analysis tabs include `ラップ順位`. At each lap, the viewer ranks valid
measured lap times across all riders in the race. The chart plots the selected
rider and riders in the active comparison display at their full-field ranks;
other riders contribute to the ranking without adding chart lines. Faster lap
time is higher in the chart; equal times share competition rank. Only valid
measured lap times are ranked, and missing or invalid values remain blank
without connecting across the gap. Lap 1 is included in this chart even when
the absolute lap-time chart hides lap-1 values because of the start-section
adjustment. Hover and selected-lap detail report full-field lap-time rank,
distinct from checkpoint rank. The chart uses the existing `tab` URL parameter
with value `lap-rank`.

## Current result collection and freshness (2026-10-06)

The collector's existing Cloudflare Worker runs hourly (`0 * * * *` UTC) and
dispatches collection for an official race date and the next two JST calendar
dates (D0 through D+2). It uses the deduplicated union of those date windows,
so overlapping races do not add duplicate hourly dispatches. No additional
Cron Trigger is required. This leaves up to 72 hourly collection slots for an
isolated race date across the three covered dates. Workers Free allows 100,000
requests per day and 10 ms CPU per invocation, has no duration charge, and
does not bill Worker subrequests. This schedule is 24 invocations per day.
Before the D+2 logic's first live Cron run, the production dashboard showed
24 invocations, 6 ms CPU time, and no errors over the preceding 24 hours.
GitHub standard hosted runners are free and unlimited for public repositories.
See [Cloudflare Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/)
and [GitHub-hosted runners](https://docs.github.com/en/actions/reference/runners/github-hosted-runners).

The viewer fetches the meet list when a page loads or the user retries a
failed request. A page that was already open does not poll for a newly
published collection; reload it to fetch the latest `meets.json` and results.

## Official race-category priority (2026-10-03)

The collector assigns category order by the stable official class priority:
`ME1`, `ME2`, `ME3+4`, `WE1`, `WE2`, `MM1`, `MM2+3`, `MU17`, `MU15`, `CK3`,
`CK2`, `CK1`. Recognized categories use this order; unrecognized category
labels follow in their existing source-relative order. The viewer displays
the resulting upstream `order` and selects its first category by default.
For `MMJ-267-002`, this makes `ME1` the default. If a URL contains a rider
from another category but omits `category`, the existing validation removes
that rider; an explicit category continues to preserve it.

## LAP-CHART-1 current behavior — inflated first-lap presentation (2026-09-24)

The lap-time chart detects a race-wide start-section effect when at least
three quality-valid riders have a measured first lap and at least two later
measured laps. For each rider, the viewer compares lap 1 with that rider's
median lap time from lap 2 onward. The adjustment activates only when the
median ratio is at least `1.6` and at least `75%` of the comparable riders
have a ratio of at least `1.5`.

When activated, only the lap-time chart omits the lap-1 series values from its
display scale. The official lap axis still includes lap 1, the chart does not
connect lap 1 to lap 2, and a visible note explains the adjustment. The raw
lap-1 measurement remains available in the selected-lap detail and existing
lap summary/statistics. Races without a race-wide signal retain the existing
chart behavior. No upstream payload, route, ranking, gap, pace, or data
quality semantics change.

## RACE-STORY-1 current behavior — measured race narrative

The selected rider's result summary includes a `レース展開` section below the
existing rank, leader-gap, and promotion fields. It exposes highest observed
rank, the largest rank movement across consecutive recorded checkpoints, and
one short narrative that reports net rank movement alongside the rider's
relative lap pace against nearby competitors.

When the measured relative-pace direction and the overall rank movement point
in different directions, the narrative does not present either as the cause
of the other. It states the rank result and pace result separately, then notes
that recorded laps alone cannot identify the reason for the rank change. Pace
wording describes the measured comparison interval rather than presuming it is
the latter half of the race.

For riders with six or more valid recorded checkpoints, the card instead
shows a two-line phase summary. It divides that rider's observed checkpoints
into equal first and latter groups, then reports each group's start-to-end
rank and relative pace as separate facts. Five or fewer checkpoints retain the
single whole-race summary, so short races are not given an artificial split.
If a phase lacks shared pace evidence, only that phase says pace cannot be
evaluated.

The comparison cohort prioritizes riders whose recorded ahead/behind relation
with the selected rider reverses. If fewer than two such riders exist, it adds
graphable riders observed within five ranks at a shared checkpoint. Pace uses
only the first and last shared valid timed laps within the interval ending at
the selected rider's final observed rank movement. A peer is eligible only
when its cumulative gap is within one selected-rider mean lap time at either
of those observations. The median relative change across at least two eligible
peers is classified as improvement, maintenance, or decline using the larger
of three seconds and two percent of the selected rider's mean valid lap time.

If the rider reaches rank 1 and holds it through consecutive valid checkpoints
to the final valid checkpoint, the narrative reports that recorded rank
continuity instead of assigning a peer-pace verdict:
`N周目に首位へ上がり、そのまま首位を守り切りました。`. An uninterrupted
recorded leader reads `首位を守り切りました。`. This does not assert a physical
solo gap, does not bridge missing or invalid checkpoints, and late pace changes
by distant riders do not change that statement.

DNF and opaque annotated-rank riders are evaluated only through their final
valid checkpoint. The viewer does not infer a DNF cause or interpret labels
such as `LapOut`/`80%Out`. Short races remain eligible when their actual
measurements satisfy the same rule. Missing, duplicated, invalid, or unmatched
lap values are not bridged; if rank or shared-pace evidence is insufficient,
the section states `記録が限られるため、レース展開は評価できません。`.

## Current behavior — result provenance and freshness

Race pages show the collector-data update time in JST, a link to the matching
public JSON file in the `cyclocross-data-collector` GitHub repository, and a
visible note that the displayed result is not an official organizer result.
The timestamp is displayed as zero-padded `YYYY/MM/DD HH:mm JST` using
Asia/Tokyo. The selected category also has a `公式リザルト` link to the
collector's canonical AJOCC race page, `https://data.cyclocross.jp/race/{raceId}`.
The viewer builds this URL only for digit-only race IDs, using the same route
the collector fetches. The race URL is not added to the JSON contract. This
source link does not make the viewer's transformed result an official result;
the existing note remains visible. Malformed timestamps show `更新日時不明`,
and collector JSON IDs are encoded as a single URL path segment. Existing race,
analysis, error, not-found, and responsive behavior remains authoritative.

## SEO-RESULT-1 current behavior — search discovery and official result links

The home page title, description, and server-rendered introduction describe
the service as a way to browse AJOCC cyclocross results and compare lap-time
graphs. Race pages use meet-specific metadata. `sitemap.xml` lists the home
page and current meet routes; `robots.txt` points crawlers to that sitemap.
Search phrases are used naturally in page text rather than repeated as a
keyword list. Search ranking and inclusion are not guaranteed.

The selected race category exposes its official AJOCC result page beside the
existing collector JSON provenance link. The active category determines the
numeric `raceId` used in the official URL. Invalid or nonnumeric IDs produce no
official link. No upstream JSON field or collector behavior changes.

## Phase 2 Slice 7 current behavior - URL-synchronized state

The Home list filters and race analysis selections are represented by readable
query parameters so reload, revisit, sharing, and browser back/forward restore
the same view. Home uses optional `season` and `series` parameters. Race uses
optional `category`, `rider`, `compare`, repeated `fixed`, `tab`, and `lap`
parameters. Race links may also carry `season` and `series` as return context
for the list link; those two values do not affect race data or analysis.

Default values are omitted: all seasons/series, the first ordered category, no
primary rider, comparison `2`, the `rank` tab, and no pinned lap. Fixed IDs
are deduplicated, limited to the existing four fixed-rider maximum, and only
retained for pinned mode. `all` remains subject to the existing graphable
rider limit. A lap is shareable only after it is deliberately selected or
navigated to; hover is transient and never changes the URL.

Invalid, stale, duplicate, and over-limit values are parsed without throwing,
fall back to the existing safe defaults, and are removed from the canonical
URL after the relevant data is loaded. A season change clears series. A race
category change clears rider, fixed IDs, tab, and lap and restores comparison
`2`. Existing data validity, error, loading, not-found, DNF, lapped, and
responsive behavior remains authoritative.

## Phase 2 Slice 1 current behavior

- Phase 2 Slice 1 adds a local `固定` comparison mode for the active race
  category. It compares the selected graphable primary rider with up to four
  individually fixed graphable riders.
- Fixed riders can be searched by normalized name or rider ID, added, and
  removed from an inline keyboard-accessible picker. Valid-checkpoint DNF
  riders remain eligible; riders without valid checkpoints are excluded.
- Fixed IDs persist while switching comparison modes, are reconciled when the
  primary changes, and are cleared when the category changes. Numeric rank
  presets and the existing eight-rider `全員` guard remain unchanged.
- URL synchronization, time-difference presentation, lap tables, and other
  Phase 2 slices remain out of scope.

## Phase 2 Slice 2 current behavior

- Charts distinguish the selected primary rider, active fixed riders in pinned
  mode, and all other displayed riders as context. The primary has the strongest
  treatment, fixed riders have distinct role colors, and context remains visible
  with a neutral low-emphasis treatment.
- Gap and pace retain the primary rider's zero baseline. In all mode the legend
  is suppressed and context riders are summarized at the hovered point instead
  of being listed individually.
- Charts use only sparse measured values. Missing values and laps are omitted;
  they are not inferred, interpolated, or aggregated across missing data.
- Slice 2 adds no new data contracts and no new production dependencies.

## Phase 2 Slice 3 current behavior

- The user-facing `タイム差` chart is the cumulative difference at the same
  lap: `target cumulative time - selected rider cumulative time`. The
  user-facing `周回差` chart is the per-lap difference at the same lap:
  `target lap time - selected rider lap time`.
- For both charts, a positive value means the target/comparison rider is
  behind or slower than the selected rider; a negative value means ahead or
  faster. The selected rider remains the `±0` baseline and is not added as a
  synthetic comparison series.
- Both charts retain the union of measured lap numbers. Missing or invalid
  values are omitted for the affected rider, and no value is inferred across
  missing laps. A missing selected-rider record prevents a difference from
  being emitted at that lap.
- For fixed riders, the tooltip shows the same-lap rank only when the
  corresponding finite metric is emitted: a valid checkpoint for `タイム差`
  or a valid timed lap for `周回差`. Context riders remain represented by the
  existing current-point aggregated metric summary; their individual ranks are
  not inferred or listed.
- Existing DNF and lapped-rider semantics remain unchanged. Slice 3 adds no
  new status interpretation or chart status label.
- Slice 4 adds the selected rider's measured lap table and compact statistics
  described below; the Slice 3 chart semantics remain unchanged.

## Phase 2 Slice 4 current behavior

- The selected rider's lap detail is built only from valid timed laps. Each
  measured row shows lap number, lap time, cumulative time, and same-lap rank.
  Missing, duplicated, invalid, non-positive, and post-DNF records are not
  reconstructed or displayed as inferred values.
- The compact summary shows the fastest measured lap (earliest lap wins a
  tie) and the arithmetic mean of all valid timed laps. Display rounding does
  not affect the selected fastest lap.
- In pinned comparison mode, each fixed rider gets a sparse same-lap lap-time
  difference using `fixed lap - selected lap`: positive means the fixed rider
  was slower and negative means faster. The maximum-loss item uses
  `selected lap - fixed lap`, and identifies the fixed rider and lap only for
  a positive matching loss. Equal maximum losses prefer the earliest lap; if
  the lap is also equal, the rendered fixed-rider order wins.
- Numeric presets and all mode keep the selected rider's statistics but do not
  add wide comparison columns. Existing charts and tooltips remain the source
  for those modes' comparison detail.
- DNF and lapped riders retain their existing status summary while showing
  any valid measured rows recorded before the boundary. No new upstream
  fields, ranking rules, or dependencies are introduced.
- Desktop uses a table and narrow screens use labeled stacked rows, so the
  numeric content remains available at 320px/390px without page-level
  horizontal overflow. Signs and status are not communicated by color alone.

この文書は、製品全体の長期的なSource of Truthである。現在の実装、テスト、既存設計、2026-09-02〜03のレビューから確認できる事実を整理する。将来の変更仕様は `docs/DESIGN.md` に記載する。

## Problem

AJOCCシクロクロスの公開結果は大会・カテゴリーごとの結果確認には使えるが、選手ごとの周回順位、累積タイム差、単周タイムの推移を同じ画面で比較してレース展開を読むには追加の整理が必要である。

本製品は、別リポジトリのcollectorが生成した正規化済みデータを使い、次を一つの閲覧フローにまとめる。

- シーズン・シリーズから大会を探す
- 大会内のカテゴリーとリザルトを確認する
- 注目選手を選び、近い最終順位の選手と周回推移を比較する
- DNF、周回遅れ、欠損・異常データを完走の通常タイム差と混同しない

## Users

既存レビューが想定している利用者は次のとおり。実ユーザーの構成比や利用頻度を示す計測データはリポジトリ内にないため、優先順位は検証済みの確定事実ではない。

- AJOCCレースへ出場し、自分の結果と周回推移を振り返る選手
- 特定の選手や近い順位の選手を比較するコーチ、チーム関係者、分析利用者
- 選手を応援し、結果とレース展開を確認する観戦者
- AJOCCのカテゴリー略号や分析指標に詳しくない初見利用者
- 会場や移動中にスマートフォンで結果を確認する利用者

## Goals

- 大会とカテゴリーを選べば、順位、順位%、選手、周回データ由来の結果、完走/DNF状態を確認できる。
- リザルト行または選手検索から注目選手を選び、順位、トップ差、ペース差、ラップタイムと、レース全員を基準にしたラップ順位の周回推移を比較できる。
- 同じ `lapNumber` の記録だけを比較し、欠損値を補完せず、計測されていない変化を示さない。
- DNFの内部連番を公式順位のように表示せず、周回遅れの完走者と区別する。
- デスクトップと狭いモバイル画面の双方で、主要情報と操作へ到達できる。
- 通信失敗、不正データ、存在しない大会で行き止まりを作らず、再試行または大会一覧へ戻れる。
- upstreamのカテゴリー名とデータ契約を尊重し、根拠のない名称・結果・状態を創作しない。

## Non-Goals

- AJOCCの公式リザルトを置き換えること、または本製品の表示を公式記録として扱うこと
- viewerから `data.cyclocross.jp` を直接スクレイピングすること
- 大会、カテゴリー、結果データを編集・登録する管理機能
- 周回単位データからコース上の正確な追い抜き地点、転倒、機材トラブル、失速原因を推定すること
- upstreamに存在しない所属、ゼッケン、カテゴリー正式名称、DNS/DSQ/OTLなどを推測表示すること
- 複数大会をまたぐ選手成績集計、ランキング、履歴管理
- 現時点で未実装の任意選手比較、URLによる分析状態共有、画像/CSVエクスポートを既存挙動として扱うこと

## Core User Flows

### 1. 大会を探す

1. `/` を開く。
2. collectorの `meets.json` を取得する。
3. 必要に応じてシーズンとシリーズを選ぶ。シーズン変更時はシリーズ選択を解除する。
4. 開催日降順の一覧から大会を選ぶ。
5. `/race/[meetId]` へ移動する。

### 2. カテゴリーのリザルトを確認する

1. 大会URLを開くと、server側で大会IDを `meets.json` に照合する。
2. 大会に保存された掲載順でカテゴリーを表示し、初期カテゴリーは先頭とする。
3. 選択カテゴリーの `race-{raceId}.json` をclient側で取得する。
4. 順位、順位%、選手、結果、状態のリザルト表を確認する。
5. カテゴリー変更時は注目選手を解除し、比較範囲を既定の `±2` へ戻す。

### 3. 注目選手を分析する

1. リザルト表の選手名、または現在カテゴリー内の選手検索から注目選手を選ぶ。
2. 選手の状態に応じて、順位/トップ差/昇格圏、DNFの到達周回/最終通過/離脱時点の差、または分析不可理由を確認する。
3. 最終順位の前後 `±0`〜`±5` を比較範囲として選ぶ。
4. グラフ表示可能な選手が8名以下のカテゴリーでは「全員」も選べる。9名以上では全員比較を無効化する。
5. 順位、ギャップ、ペース、ラップタイム、ラップ順位の5タブを切り替えて周回推移を確認する。

### 4. 失敗から復旧する

- 大会一覧またはレースJSONの取得失敗時は、原因に応じた説明と実fetchを行う再試行を表示する。
- 存在しない大会IDは専用not-found画面を表示する。
- レース取得エラーとnot-found画面から大会一覧へ戻れる。
- データ品質異常または周回なしの選手はリザルトから消さず、分析できない理由を表示する。

## Product Constraints

### Data source and ownership

- viewerのデータ源は `https://raw.githubusercontent.com/tai1729/cyclocross-data-collector/main` にある `meets.json` と `data/race-{raceId}.json` である。
- データ収集・スクレイピング・生成は別リポジトリの責務であり、このリポジトリは閲覧と派生計算を担当する。
- categoryの表示名と順序はupstream値をそのまま使う。全国共通名称へ推測正規化しない。
- 現行Rider契約で確認済みの状態は `finished | dnf`、品質は `ok | error` である。
- 現行データには、所属、ゼッケン、公式結果文字列、信頼できる公式結果URLが含まれない。

### Data semantics

- 有効チェックポイントは、正の整数 `lapNumber` と有限の `cumulativeTimeSec` / `rankAtLap` を持つ一意な記録である。
- 同一選手内で重複した `lapNumber` は曖昧なため、その周回番号の記録を計算対象外とする。
- 単周タイムは `lapTimeSec > 0` かつ、1周目または直前周回の有効チェックポイントがある場合だけ有効とする。
- 2周目以降から始まる最初の記録は累積差と順位には利用できるが、単周ラップ/ペースには利用しない。
- 欠損周回、選手の終了後、不正値は補完しない。グラフの線も欠損をまたいで接続しない。
- DNFの `finalPosition` は完走者の後ろに付く内部連番であり、公式順位として表示しない。
- `finished` でもleaderより最終周回が少ない場合は周回遅れとして順位と `-N周` を表示し、DNFとは扱わない。
- DNFの差はleaderの同じチェックポイントが存在する場合だけ「離脱時点の差」として扱う。
- 順位%はviewer側で、取得済みの `riders` 件数をDNS等の結果行がない選手を除いたスタート人数として使い、`floor(finalPosition / riders.length * 100)` で算出する。数値順位の完走者と公式注記付き順位（足切り等）に表示し、DNFの内部連番には表示しない。DNS等の未収録行にも表示しない。

### Platform and UX

- Next.js App Router、React、TypeScript、Recharts、Tailwind CSS、shadcn/Base UIという現行構成を基準とする。
- UIは温かい紙色、濃いインク色、オレンジの主要アクセント、等幅数字を使うレース計測ボードの方向性を保つ。
- モバイルでは大会名や結果表を横スクロール前提にせず、320px/390px級の狭い幅でも主要情報を読めることを重視する。
- 主要なモバイル操作は原則44px相当、keyboard focusは視覚的に確認可能、選択・状態は色だけに依存させない。
- 周回値は離散的な実測点である。順位はstep線、タイム系列はlinear線を使い、曲線補間を行わない。

### Compatibility

- 公開route `/` と `/race/[meetId]` を維持する。
- `MeetEntry`、`RaceResult`、`Rider`、`LapRecord` はupstream JSONとの境界契約であり、変更にはcollectorとの互換性確認が必要である。
- エラー種別 `not-found | network | http | invalid-data` と、既存の復旧導線を安易に統合・削除しない。
- 認証、アカウント、秘密情報を前提としない。外部JSONは `lib/dataSource.ts` でtop-levelとriderの最低限shapeを確認し、lap recordの有効性は `lib/dataTransform.ts` で利用時に判定する。完全なruntime schema検証済みとはみなさず、値をHTMLとして直接挿入しない。

## Existing Behavior

### Routes and loading

- `/` はClient Componentで大会一覧を取得し、loading skeleton、取得エラー、再試行を表示する。
- `/race/[meetId]` はServer Componentで大会の存在を確認し、存在しなければ `notFound()` を使う。
- 大会が存在する場合、`RaceViewer` がカテゴリー選択とレースJSON取得をclient側で管理する。

### Selection and result display

- シーズン/シリーズfilterはローカルstateで、URLには保存しない。
- カテゴリーはupstreamの `order` 順、初期値は先頭カテゴリーである。
- リザルト表は5列（順位、順位%、選手、結果、状態）で、最大高を設け縦スクロールする。
- リザルト表の選手をkeyboardで選べ、分析領域へfocusを移せる。大人数時は表を飛ばすskip linkがある。
- 選手検索は現在カテゴリー内の氏名だけを対象とし、NFKC、空白除去、英字大小文字を正規化する。

### Analysis

- 注目選手選択後にSummaryと比較範囲を表示する。
- 既定比較は最終順位の前後2位以内で、任意の複数選手を直接追加する機能はない。
- chart初期タブは順位である。
- 順位とラップ順位は `stepAfter`、ギャップ/ペース/ラップタイムは `linear`、すべて `connectNulls={false}` である。
- ラップ順位は各周回の有効な実測単周タイムをレース全員で順位付けし、選択中と比較中の選手をその全体順位で表示する。同タイムは競技順位（`1, 1, 3`）で扱う。欠損・無効値は表示せず、周回をまたいだ推定をしない。
- 比較系列の色は最終順位順に8色を循環する。8名超の全員比較はUIで禁止する。

### Phase 2 Slice 5 current behavior — accessible chart detail

- 各chartの直下に、選択した周回の実測値を常設する詳細領域を表示する。
- hoverは未固定の選択周回を更新し、chartのtap/clickまたは詳細領域の
  周回操作は選択を固定する。解除操作で固定を外せる。
- 詳細領域はnativeの周回選択、前後周回ボタン、選択周回ラベル、選手別の
  値を持ち、keyboardでもhover/tapと同じ情報へ到達できる。主要操作は
  44px相当以上でfocus-visibleを表示する。
- 順位は有効checkpoint、ラップは有効timed lap、タイム差は既存の累積差、
  周回差は既存の単周差を使う。欠損・重複・不正値は「未計測」とし、推定
  やゼロ補完を行わない。
- 既存tooltipとchartの線種、疎なデータ、比較状態、route/error動作を維持し、
  320px/390pxでもページ水平overflowを発生させない。

### Known uncertainty

以下は既存資料から確定できないため、将来taskで必要になった時点で確認する。

- AJOCCとの公式な関係、公式表示として許容される表現、ブランド利用条件
- 正規の本番URLと、公開環境がどのcommitを反映しているかを示す運用方法
- 実利用者の構成、最頻タスク、端末比率、各分析タブの利用頻度
- `promotionZoneRank` の全カテゴリーに対する業務ルールとupstreamでの生成根拠
- 将来upstreamに追加される可能性があるstatusや公式結果fieldの契約

## Historical References

- `docs/superpowers/specs/2026-09-01-season-series-meet-category-filter-design.md`
- `docs/superpowers/specs/2026-09-02-shadcn-race-board-design.md`
- `docs/history/2026-09-02-product-review.md`
- `docs/history/2026-09-03-first-time-user-ux-test.md`
- `docs/history/2026-09-03-data-visualization-review.md`
- `docs/history/2026-09-03-integrated-product-improvement-roadmap.md`
- `docs/history/2026-09-03-phase-1-implementation-plan.md`
- `docs/history/2026-09-03-phase-1-ux-regression-review.md`
- `docs/history/2026-09-05-phase-3-1-time-difference-spike.md`
- `docs/history/2026-09-05-project-handoff.md`

これらは作成時点の設計・レビュー・履歴資産であり、削除しない。現在の挙動と矛盾する記述（例: Phase 1実装前の公開版評価、当時存在しなかったtest script）は、日付付きの履歴として解釈し、現在の実装と本書を優先する。

## Additive cross-repository contract — LapOut / 80%Out annotated ranks (design approved 2026-09-14)

This is a planned additive contract for the next collector/viewer change; it is
not part of the `v1.0.0` release described above. Until the ordered release is
complete, existing payloads and the current `finished | dnf` behavior remain
unchanged.

### Source rank parsing and payload fields

- The collector reads the rank cell's DOM `textContent`, never an HTML string.
  A source row is accepted when the cell starts with a positive,
  safe integer written in ASCII digits and may have an optional non-empty note,
  such as `LapOut` or `80%Out`. Full-width digits may be explicitly normalized
  to ASCII for numeric parsing only; the displayed label remains source text.
- A pure numeric cell maps to `status: "finished"`. The existing literal
  `DNF` cell maps to `status: "dnf"`. A numeric prefix with any non-empty
  suffix maps to `status: "annotated-rank"`; the suffix is intentionally
  meaning-free and must not be interpreted as a new result rule.
- `finalPosition: number` is the internal numeric key for stable sorting,
  neighbor `±N` comparison, and URL/state restoration. It is never a claim
  that the numeric prefix is the complete official label.
- `officialPositionLabel?: string` is the non-HTML source rank-cell
  `textContent` used for official wording in the results table and rider
  picker. Only incidental outer whitespace may be trimmed; no note may be
  synthesized, translated, or assigned semantics. An annotated row must carry
  a non-empty label; legacy rows may omit the optional field.
- Rows beginning with `DNS`, `DSQ`, `OTL`, or another unknown/non-numeric
  status are not automatically accepted or mapped to `finished`, `dnf`, or
  `annotated-rank`. They remain excluded/diagnostic data under the collector's
  existing unsupported-status behavior.

### Known numeric-less source exclusions — Limited B (approved 2026-09-15)

The collector validator keeps the existing known-excluded diagnostic statuses
(`?`, `DNS`, `DSQ`, and `OTL`) and adds exactly `FIN`, `FIN/OPEN`, `DNS/OPEN`,
and `DNF/OPEN` to that same known numeric-less set. These four labels are
accepted only as non-fatal strict-validator exclusions: they remain in
inventory status counts, but never become a viewer `rider`, `finalPosition`,
`officialPositionLabel`, or chart/graphable record. No separate numeric rank
column is assumed for them.

This exception does not change the exact standalone `DNF` branch. A literal
`DNF` continues to be imported as the existing `status: "dnf"` rider and keeps
its existing graphability rules. The known numeric-less cases must not be
absorbed before that parser branch. All other unknown or malformed inputs,
including control-character and overflow values, remain strict-fatal. The
annotated-rank positive numeric-prefix contract above is unchanged.

The collector-side change is gated by artifact/test review. Regeneration starts
from scratch for `2024-25` and `2025-26` with `--force`; `2023-24` is checked
for strict-validator consistency with the new known set. Intermediate diffs
and temporary preloaded data are not published. After every target artifact is
strict and reviewed, the repositories use normal commits/pushes followed by
Raw-source and viewer Production smoke checks.

### Confirmed lap-time regression gate — global C0 sentinel / LF (approved 2026-09-15)

A confirmed collector/data regression replaced the global C0 sentinel with LF
and caused every lap-time value in the affected generated artifacts to become
`null`. This is a parser/data-integrity failure, not a valid sparse-lap or
no-lap result. Sentinel matching must be exact: whitespace, including LF and
whitespace-only source cells, is excluded from the sentinel grammar and must
not be accepted as a sentinel or converted into a lap time. A valid
clock-shaped source value must remain a usable measured lap after parsing.

The regression suite must retain source-backed fixtures for newline-delimited
time values and for races `24579` and `25888`. Each fixture must prove that
clock-like source values produce non-null usable laps and that no values are
fabricated across missing or invalid records. The hard quality-gate failure is
exactly `clock-like source values >= 1 AND accepted riders >= 1 AND usable laps == 0`:
the source lap table contains one or more clock-like values, it contains one
or more accepted riders, and normalization produces zero usable laps. A
structurally valid JSON artifact must still be rejected and not published when
this gate fires.

On this failure, stop publication and restore the generated artifacts from the
last known-good `origin` revision before attempting regeneration. Do not repair
the generated JSON by hand, publish an intermediate/partial output, or rerun
on top of contaminated generated artifacts. Regeneration resumes only from the
restored origin artifacts after the parser fix and the three regression
fixtures plus the zero-usable-lap gate pass.

### Viewer meaning and compatibility

- The viewer's additive shape guard accepts legacy `finished`/`dnf` riders and
  the exact new `annotated-rank` shape, while retaining invalid-data handling
  for unknown status values, malformed labels, and malformed numeric fields.
  Rendering uses ordinary text nodes; it never injects the label as HTML.
- An `annotated-rank` rider with `dataQuality: "ok"` and at least one valid
  checkpoint participates in primary selection, fixed comparison, numeric
  `±N` comparison, charts, and URL restoration exactly like other graphable
  riders. Missing checkpoints or `dataQuality: "error"` retain the existing
  visible result row and analysis-unavailable behavior.
- The table and picker show `officialPositionLabel` for annotated rows. The
  annotation is not inferred to mean DNF, lap-down, DNS, DSQ, OTL, finish
  percentage, or any other status; existing DNF/lap-down summaries and the
  `all` limit (allowed only when graphable riders are `<= 8`) remain
  authoritative.
- Lap series remain measured data: no checkpoint or value is appended after a
  rider's final measured point, and a gap is shown only when both riders have
  an actual checkpoint at the same lap. Existing sparse chart, public route,
  loading/error/not-found, security, and no-HTML boundaries remain unchanged.

### Release boundary

The normal collector-first release order has one explicit exception for this
contract: publish the viewer's additive guard backward-compatibly first, then
publish the collector parser and regenerated data, and only then run the final
production smoke. The collector repository has no standard product docs, so
this section and its detailed design/plan/audit sections are the cross-repo
source of truth for collector changes, regeneration, and verification.
