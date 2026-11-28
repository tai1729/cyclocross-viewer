# AJOCC Lap Time Viewer — Current Design Entry

## Current project status — PUBLIC RELEASED (2026-09-12)

The project is publicly available in Production at
`https://ajocc-laptime-viewer.vercel.app/`. The design records below preserve
the completed DATA-1 and earlier UX implementation decisions; they are
historical records, not an indication that the public release is pending.

## Current design — Feedback page refresh and annotated rank split (FEEDBACK-UI-1)

Status: APPROVED（2026-11-28、利用者の承認）。`feature/title-and-season-appearances` で実装。

- 結果表で、足切りなど注記付きの順位（例: `11 (80%Out)`、`2 LapOut`）は、順位の列に数字（`11`）、状態の列に注記（`80%Out`）を出す。成績カードの「公式表記」は元の表記のまま。
- ご意見・不具合の画面を作り直す。送る中身（カテゴリー・内容・画面の状態・連絡先）、匿名送信、API と検証は変えない。
  - 白いカードにまとめ、見出しの下に「気づいたことを気軽に送ってください（匿名で送れます）」。上の「戻る」は「← 戻る」。
  - 種類はプルダウンをやめ、6 つのボタン（ラジオボタン）を並べる。選んだボタンは色と枠で分かる。キーボードでも選べる。
  - 内容の入力欄は、選んだ種類に合わせて例文（placeholder）を変え、「N / 4000」の文字数を出す。
  - 長い注意書きは「一緒に送る情報」として `details` に折りたたむ（文言は変えない）。
  - 送信ボタンはアクセント色で、スマホでは横いっぱい。送信後はチェックとお礼に加え、「表示中の画面に戻る」と「続けて送る」を出す。

## Current design — Site title and season-grouped rider appearances (TITLE-SEASON-1)

Status: APPROVED（2026-11-28、利用者の指定）。`feature/title-and-season-appearances` で実装。

- サイト名を「AJOCC ラップビューア」にする。トップの見出しは「AJOCC ラップビューア」（「ラップビューア」をアクセント色）で、小見出し「AJOCC CYCLOCROSS」は消す。ブラウザのタブは「AJOCC ラップビューア｜シクロクロスの大会結果・ラップグラフ」、各ページのタイトルの後ろも「| AJOCC ラップビューア」にする。
- 選手検索で選手を開くと、出場レースをシーズンごとにまとめる。最新のシーズンだけ開いた状態で全レースを出し、ほかのシーズンは「2024-25（17件）」のボタンだけを出す。押すとそのシーズンの出場レースを全部出し、もう一度押すと閉じる。SEARCH-POLISH-1 の「さらに表示（残りN件）」はこれに置き換える。
- 検索で見つかりやすくする追加の対策（大会結果の HTML 化・構造化データ・選手ページ）は、利用者の判断で今回は行わない。
- 選手索引をシーズンごとのファイルに分ける（利用者の判断、2026-11-28）。1 ファイルにまとめたままだと過去シーズンを足すと GitHub の 50MB の警告を超え、毎年約 3〜5MB ずつ増えていずれ 100MB の上限に届くため。collector は `rider-index/manifest.json`（新しい順のシーズン一覧）と `rider-index/{season}.json`（改行なし、1 シーズン約 4.4MB）を書く。viewer の検索 API は manifest と全シーズンを並行して読み、選手ごとにまとめる（名前と分析可否は新しいシーズンのもの、出場数は合計、出場レースは新しい順に最大 200 件）。1 つでも読めないか不正なら従来の `rider-index.json`、それも駄目なら従来の走査に戻る。移行の順番: collector が両方を書く → viewer を本番へ → 過去シーズンを足す → `rider-index.json` を書くのをやめる。手元の 4 シーズン分で、まとめた結果が従来の `rider-index.json` と全 5,933 選手で一致することを確認した。
- 過去シーズンの追加（2026-11-28、利用者の承認）: 2017-18〜2022-23 の 6 シーズン（309 大会・5,164 レース）を取り込み、全 10 シーズン・599 大会・9,019 レース・11,555 選手になった（collector `main` 70a10950）。カテゴリーが公開されていない 61 大会（多くは 2020-21）は対象外。古い表のため collector を直した: 「-1周」など負の番号の列を周回番号として扱わない、番号だけの表でも 1 周ごとのタイムを見分ける、`DNF(Lap-Out)` を DNF として読む、`4/OPEN` のようなオープン参加を `FIN/OPEN` と同じく除く、同じ選手の重複行は最初の行だけ残す。全 9,019 レースを公式ページと照合し、悪化するレースは 0 件、`build-artifacts --strict` の失敗も 0 件。`rider-index.json` は 54.6MB になり GitHub の警告を超えるため書くのをやめた（viewer はシーズンごとのファイルを読み、それが読めないときは従来の走査に戻る）。

## Current design — StartLoop as lap 1 and a lap-1 toggle (STARTLOOP-1)

Status: APPROVED（2026-11-28、利用者と相談して決定）。collector は `fix/start-loop-first-lap`、viewer は `fix/rider-search-collapsed-status` で実装（2026-11-28）。collector test 75・typecheck、viewer test 335・typecheck・lint・build が通過。StartLoop のある今季 45 レースを公式ページから読み直し、StartLoop に計測値がある 26 レースの先頭選手の累計が公式の完走タイムと 0.3 秒以内（1 周ごとのタイムの丸めの積み重ね）で一致することを確認（FUKAYA の 19 レースは公式のラップ表自体が完走タイムより 12〜14 秒短く、これは変えない）。利用者の承認を得て collector `main` に反映し（2026-11-28、1f96a2c2）、4 大会 25 レースを取り直した（28561 は完走者なし、29108 は出走者なしで変化なし）。続けて、周回番号の無い列でも過半数の選手に計測値があれば 1 周として数えるよう一般化し（0.0 の選手が多い列は計測していない列とみなす。出遅れなど 1 人だけに値が入る例が 7 レースあった）、全 3,853 レースを公式ページと照合した。悪化するレースは 0 件（分析不可の選手数も不変）。過去シーズンを含む StartLoop の 378 レースを取り直した（collector `main`、596754da）。

背景: 公式のラップ表に `StartLoop` 列があるレースがある。スタート地点とゴール（計測）地点が大きく離れているコースで起き、公式の周回数（`距離・周回数` の ×N Lap）には StartLoop も含まれる。つまり StartLoop は 1 周目である。collector はこれまで StartLoop 列を捨てていたため、2026-27 の 26 レースで次の不具合があった（利用者からの不具合報告。2026-11-28 に今季 434 レースを公式ページで調べた）。

- TKI-267-001（19 レース）: 値は 1 周ごとのタイム。1 周目が抜けて累計タイムが 1 周ぶん短く、最終周がデータなしになる。
- MMJ-267-004（4 レース）: 値は累計タイムなのに、StartLoop があると 1 周ごとのタイムとみなして足し算し、累計が数倍になる。
- CCM-267-002/003（3 レース）: StartLoop しかないキッズレースで、周回データが空になる。
- TKI-267-002 は全員の StartLoop が 0.0 で、実際の計測値ではない。

### collector

- StartLoop に 0 より大きいタイムを持つ選手が 1 人でもいれば、StartLoop を 1 周目にし、公式の「k周」を k+1 周目にする。全員 0.0 や空のときは、これまでどおり StartLoop 列を飛ばす。
- 値が 1 周ごとのタイムか累計タイムかは、列があるかどうかで決め打ちしない。リザルト表の完走タイムと照らし合わせ、最後の値が完走タイムに合う（累計）か、合計が合う（1 周ごと）かで決める。照らし合わせられないときは、全員の値が前の列より増えていて、2 列目が 1 列目の 1.5 倍以上なら累計とみなす。
- 累計タイム・各周回の順位・タイム差・最速ラップ・平均ラップは、1 周目を含めて計算する。
- 再発防止として、raceId の振り直しに気づけるようにする。discovery は既知の大会を飛ばしているが、開催日が直近 14 日以内の既知の大会はカテゴリーを毎回読み直し、raceId が変わっていれば新しい ID で収集する。
- 修正後、影響する 26 レースを取り直す（本番データの更新なので利用者の承認を得てから）。過去シーズンは別に調べる。

### viewer

- 「ラップ」と「周回差」のグラフに「1周目を表示／隠す」の切り替えを付ける。消したままにはしない。ほかのグラフ（順位・タイム差・ラップ順位）は 1 周目で縦軸が広がらないので変えない。
- 既定: 1 周目が外れ値のときだけ最初から隠す。これまでの「1 周目が 1.6 倍以上長いときにラップのグラフから自動で外す（切り替えなし）」仕組みを置き換える。外れ値の判定は従来の形を保ち、選手ごとに「1 周目 ÷ 2 周目以降の中央値」を出し（2 周目以降が 2 周以上ある選手が 3 人以上必要）、その中央値が 1.3 以上か 0.7 以下で、かつ 75% 以上の選手が同じ側にあるとき。1 周目と 2 周目以降の両方に計測値が無いレースでは切り替えを出さない。
- 隠しているときは、グラフの上に「1周目を非表示にしています」と出し、既定で隠したときは「スタート位置の関係で、ほかの周と長さが大きく違うためです。」を添える。ボタン 1 つで表示に戻せる。
- 切り替えはカテゴリーを変えると、そのカテゴリーの既定に戻る。共有リンクには含めない。
- 結果表・周回の詳細・最速ラップ・平均ラップは切り替えに関係なく 1 周目を含める（公式の記録どおり）。

## Current design — Rider search and wording polish (SEARCH-POLISH-1)

Status: APPROVED（2026-11-28、利用者の依頼による小さな変更）。`fix/rider-search-collapsed-status` で実装。

- スマホで折りたたんだ「選手から探す」のボタンに、検索の状態（検索中… / 結果 N件 / 一致なし / 検索できませんでした）を出す。
- 大会ヘッダーの「公式リザルトではありません」を消す。画面上の「選手ID」はすべて「AJOCCコード」と呼ぶ。
- 選手検索の結果は選手ごとに開閉する。複数の選手が見つかったときは名前・AJOCCコード・出場回数だけを並べ、選手を押すと出場レースの一覧が開く。1 人だけのときは最初から開く。
- 出場レースは新しい順に 6 件を出し、残りがあれば「さらに表示（残りN件）」で 10 件ずつ足す。API が選手ごとに返す出場レースは新しい順に最大 200 件（以前は 6 件）。本番の検索は collector の `rider-index.json` を読むため、collector 側の上限も 200 件に広げた（collector `main` e1873b0b、ファイルは 8.7MB → 21.6MB、gzip で約 1.2MB）。200 件を超える選手は、全部出したあとに「新しい順に200件まで表示しています。」と出す。

## Current design — Comparison controls: always-visible range and picking from results (COMPARE-2)

Status: APPROVED（2026-11-28）。`feature/compare-2` で実装（2026-11-28）。test 320・typecheck・lint・build が通過。1366px で 26 名のカテゴリーの「全員」（近い順位 2 名が色付き・ほか 21 名が灰色）、結果表の「＋比較」で指名モードになりスクロールと注目選手が変わらないこと、320px でボタン列が 1 行に収まり「＋比較」で結果タブに留まることを確認。実装者の判断: グラフにできない選手には「＋比較」を出さない。指名が 0 名になる操作と、有効な指名の無い共有リンクは ±2 に戻す。指名した選手は凡例でも「指名」と呼ぶ（以前の「固定比較」）。320px では「＋比較」を選手名の下に置く。

### 背景

- Phase 4 までの Preview を利用者が実機で確認し、比較範囲の操作感が「いまいち」と評価した。具体的には次の 4 点。
  - いちいち開閉しないといけない。
  - PC では選手の指定を結果表から選べない。
  - 選手指定（名前の検索で選ぶ）の操作感がいまいち。
  - ±5 までの上限と、「全員」が 8 名以下でしか使えない理由が分からない。
- ±5 と「全員 8 名以下」は技術的な上限ではない。線が重なって読めなくなるのを避けるための表示ルールで、AGENTS.md に書かれている。

### 利用者が決めたこと

- 「全員」を人数にかかわらず、いつでも使えるようにする（2026-11-28）。

### 変更（モックアップ ①② の方向。①② は実装者の提案で、この設計の承認で確定する）

- **① 比較範囲を常に表示する**: グラフのカードの上部、グラフ種別タブのすぐ上に、ピル型のボタン列「±1 ±2 ±3 ±5 全員 指名」を常に表示する（スマホ・PC 共通）。押すとすぐに切り替わり、開閉はしない。選択中は黒地に白文字（色以外でも分かる）。ボタン列の右に「現在 N 名」を出す。
  - `DesktopComparisonMenu`（PC のドロップダウン）と `MobileComparisonDisclosure`（スマホの開閉）は廃止する。
  - ±0 と ±4 はボタンから外す（実装者の判断: 320px で 6 個を 1 行に収めるため）。ただし、共有リンクの `compare=0` / `compare=4` はこれまでどおり読み取って表示し、その間はどのボタンも選択中にせず、「現在 N 名」の横に「±4」のように表示する。
  - 「指名」ボタンは、指名した選手が 1 名以上いるときだけ押せる。0 名のときは押せず、「結果表の『＋比較』で選べます」と添える。
- **② 選手の指名は結果表から**: 結果表の各行の右端に「＋比較」ボタンを置く（注目選手の行には出さない）。押すとその選手を指名に加え、比較モードを「指名」に切り替える。指名済みの行は「比較中 ✓」になり、もう一度押すと外す。指名は最大 8 名（`MAX_PINNED_FIXED_RIDERS`。2026-11-28 に利用者の判断で 4 名から 8 名に拡大。8 名分の色・線種・点の形を用意する）で、上限に達したら他の行のボタンは押せなくし「上限8名」と表示する。
  - 行そのものを押したときは、今までどおり注目選手の切り替え（スマホはグラフタブへ移る）。「＋比較」はスマホでも結果タブに留まる。
  - ±や「全員」を押すと指名は解除する（既存の挙動）。
  - 名前の検索で比較する選手を選ぶ `ComparisonRiderPicker` は廃止する（選手を選ぶ手段を結果表に一本化する）。
- **③ 「全員」をいつでも使えるようにする**: 人数の上限（`MAX_ALL_COMPARISON_RIDERS = 8`）による「全員」の無効化をやめる。
  - 9 名以上のときの描き方: 注目選手は今の太線。最終順位で前後 2 名以内の選手は今の「参考選手」の色付きの線。指名した選手は今の固定比較の線。それ以外は細い灰色の線（1px、点なし）で、全体の中での位置だけが分かるようにする。
  - 灰色の選手は凡例に個別に出さず「ほか N 名（灰色）」とまとめる。選択中の周回の詳細（`ChartDetailPanel`）とツールチップにも個別には出さず、件数だけを示す。
  - 8 名以下のときは、今の「全員」と同じ描き方のまま。

### 受け入れ条件

- 比較範囲のボタン列が開閉なしで常に見え、1 回押すとグラフが変わる。320px で 1 行に収まり、横スクロールしない。
- 結果表の「＋比較」で指名でき、比較モードが「指名」になる。もう一度押すと外れる。4 名を超えて追加できない。行を押したときの注目選手の切り替えは変わらない。
- 80 名のカテゴリーでも「全員」が押せ、注目選手と近い順位の選手の線が読める。灰色の線は凡例・詳細・ツールチップに個別に出ない。
- 共有リンクの `compare` の値（`0`〜`5` / `all` / `pinned`）は今までどおり読める。
- AGENTS.md の「比較範囲」の記述を、この設計に合わせて更新する。
- `npm test`・`npx tsc --noEmit`・`npm run lint`・`npm run build` がすべて通る。

### 実装者に任せること

- ボタン列の余白・文字サイズ、灰色の線の色の具体値
- 「＋比較」ボタンの幅と、結果表の列幅の調整

## Current design — Visual refresh: race page, share sheet (VISUAL-1)

Status: APPROVED（2026-11-28）

### 目的と背景

- 利用者が Phase 0 の Preview を実機で確認し、「共有ダイアログに限らず、シンプルだが質素すぎる」と評価した。参考サイトはなく、利用者の経験則による評価である。
- 方向性の違う 3 案（A: スポーツ速報風、B: すっきりモダン、C: レース会場風）をモックアップで比較し、利用者が要素ごとに選んだ。
- 目的は、配色を大きく変えずに「作り込まれている」と感じられる見た目にすること。数字（順位・タイム）を主役にし、情報のまとまりを形で示す。

### 利用者が決めたこと

| 要素 | 採用 | 内容 |
| --- | --- | --- |
| 順位 | 順位案② | 選手名の右に「24人中」（小）＋「6位」（大・赤茶・等幅数字）。最初の案「6 / 24」は利用者が却下した |
| トップ差・最速ラップ・平均ラップ | C | 上辺に茶色の帯がある小さなカードを 3 枚横並びにする。ラベル・値・補足（「最終周」「3周目」「全8周」）の 3 段 |
| グラフ種別タブ | A | 下線型のタブ。選択中は太字＋赤茶の下線 3px。選択されていないタブは灰色の文字 |
| 共有シート | B | URL が見える欄と、その右端に一体化した「コピー」ボタン |
| 「今の表示を含める」 | A / C | トグルスイッチではなく四角いチェックボックス。説明文「カテゴリー・選手・グラフの状態もリンクに入れます」を添える |

### 配色とトークン（実装者の判断）

- 配色は A〜C のどれにも寄せず、今のトークン（`globals.css` の `paper` / `ink` / `flag` / `flag-soft`）を維持する。カード上辺の帯と補助的なラベルには、既存の `--chart-4`（`#92622b`）を `--color-accent-bar` のような名前で追加して使う。理由: 要素ごとに採用元が違うため、配色まで混ぜると統一感がなくなる。
- 新しい production dependency は追加しない。アイコンは導入済みの `lucide-react` を使う（共有は `Share2`、コピーは `Copy`、OS 共有は `Share`）。
- 数字（順位・タイム・差）は等幅数字（`font-mono` または `tabular-nums`）にそろえる。

### レース画面（UI-DEVICE-1 の構成に載せる）

- **ヘッダー**: 大会名、開催日・会場の 1 行、カテゴリーはピル型（`flag-soft` の背景・赤茶の文字）の選択。共有ボタンはスマホでは丸いアイコンボタン（44px、`aria-label="共有"`）、PC ではアイコン＋「共有」の文字にする。
- **選手カード**: 白いカード。左に選手名（太字）とチーム名、右に順位。
  - 完走: 「N人中」＋「M位」。N はそのカテゴリーの出走者数（`riders.length`）、M は公式の最終順位。
  - 周回遅れ（`finished` で leader より周回が少ない）: 「N人中 M位」の下に「-1周」を添える。
  - DNF: 順位の数字は出さず「DNF」と表示する（`finalPosition` は内部の連番であり、公式順位として表示しない既存ルールを守る）。
  - 順位が確認できないとき: 「順位確認不可」。
- **成績カード 3 枚**（選手カードの下）:
  - トップ差・最速ラップ・平均ラップ。値と補足は既存の `SummaryCard` / `LapSummaryCard` と同じ計算を使い、新しい計算は作らない。
  - DNF のときは、1 枚目を「離脱時点の差」にする（leader に同じ周回のチェックポイントがある場合だけ。それ以外は「—」）。
  - 値が出せないときは「—」と補足「記録なし」を表示する。補完や推定はしない。
  - 320px 幅でも 3 枚を横並びにする。値が入りきらない場合は、値の文字を小さくする（折り返さない）。
- **グラフ種別タブ**: 実際のタブは 5 つ（順位 / タイム差 / 周回差 / ラップ / ラップ順位）。モックアップは 3 つで描いたが、5 つとも同じ下線型にする。
  - スマホでは 5 つを等幅で 1 行に並べる。横スクロールは使わない（入れ子スクロールを作らない UI-DEVICE-1 の方針に合わせる）。320px で入りきらない場合は、文字を 12px まで下げる。
  - 比較範囲の選択は、PC ではタブ列の右端に置く。スマホでは既存の位置のままにする。
- **結果表（PC の左カラム）**:
  - 選択中の選手は `flag-soft` の背景と、左端の赤茶の帯 3px で示す。
  - 比較中の選手には「比較」の小さなタグ（文字あり）を付け、色だけで伝えない。
  - 行はホバーで背景を変える。
- **下部タブ（スマホ）**: 選択中のタブは赤茶の文字と、太字・上の短い帯で示す。

### 共有シート

- 見出し「このページを共有」と、× アイコンだけの閉じるボタン（44px、`aria-label="閉じる"`。文字は出さない: 利用者の判断 2026-11-28）。スマホでは上端につまみ（ハンドル）を表示する。つまみは見た目だけで、ドラッグで閉じる操作は付けない（実装者の判断）。
- URL 欄: 角丸 12px・`paper` 背景。URL は 1 行で、はみ出す部分は末尾を省略する（全体は `title` 属性と選択で確認できるようにする）。右端に赤茶の「コピー」ボタン（アイコン＋文字、高さ 44px）を一体化する。
- コピーに成功すると、ボタンの文字を約 2 秒間「コピーしました ✓」に変え、`aria-live` でも同じ文を読み上げる。失敗したときの「リンクを選択してコピーしてください」の文と、欄を選択する挙動は維持する。
- 「今の表示を含める」: 枠で囲んだ行の中に、四角いチェックボックス・ラベル・説明文を置く。行全体をタップ対象にする。既定はオフ（UI-DEVICE-1 の決定のまま）。
- 「ほかのアプリで共有…」: `navigator.share` が使える端末だけに出す、枠線ボタン。
- 挙動（URL の組み立て、既定オフ、`navigator.share`、AbortError を無視）は Phase 0 の実装から変えない。見た目だけを変える。

### 進め方

- 共有シートと共有ボタンのアイコン化は、Phase 0 のブランチ（`feature/ui-device-phase0`）で先に行う。すでにある画面を変えるだけで、UI-DEVICE-1 の構成変更を待つ必要がないため。
- 選手カード・成績カード・タブ・結果表の見た目は、UI-DEVICE-1 の Phase 1（スマホ）と Phase 2（PC）でそれぞれの画面を組み直すときに一緒に適用する。同じ部分を 2 回作り直さないため。
- トップページの見た目は、Phase 3 の前にモックアップを見せて決めた（下の「トップページ（2026-11-28 利用者が承認）」）。

### トップページ（2026-11-28 利用者が承認）

- 見出し（`h1`）の文言は SEO-RESULT-1 のまま残し、スマホでは文字を小さくする。説明文も残す。
- スマホ:
  - シーズン・シリーズの絞り込みは、ピル型の選択ボタン 2 つを 1 行に並べ、ページ上端に固定（`sticky`）する。選択中（「すべて」以外）のピルは `flag-soft` の背景と赤茶の文字にする。
  - 「選手から探す」は、点線の枠の 1 行ボタン「選手名から探す（大会をまたいで検索）」にたたむ。押すと既存の検索フォームが開く（`aria-expanded`）。開いたときに入力欄へフォーカスを移さない。
  - その下に「N 大会」と「データ更新」の行、続けて大会一覧。
- 大会一覧の行（スマホ）: 左に日付の枠（太い等幅の「月/日」と小さな「年 曜日」）、右にシリーズの小さな枠線タグ（`accent-bar`）と大会名（太字）、右端に「›」。行全体がリンク。
- PC（≥1024px）: 左カラム（280px）に絞り込みのカードと選手検索のカードを置き、`sticky` にする（中身が画面より長いときは左カラムの中だけスクロール）。右カラムに大会一覧。一覧の上端に「N 大会（新しい順）」と「1〜M件」を出す。行は「日付（等幅）｜シリーズのタグ｜大会名｜›」の 4 列で、マウスを乗せると `flag-soft` の背景。
- 「さらに表示（残り N 件）」は一覧の末尾に、枠線つきの全幅ボタンで置く（UI-DEVICE-1 の 40 件ルール）。
- 曜日は `meetDate`（YYYY-MM-DD）から UTC で計算し、端末のタイムゾーンでずれないようにする。日付が不正な形のときは、曜日を出さずに元の文字列を表示する。

### 受け入れ条件

- 共有ボタンがスマホでアイコンだけ（`aria-label="共有"`）、PC でアイコン＋文字になる。
- 共有シートで URL が見え、「コピー」を押すとボタンの文字が「コピーしました ✓」に変わる。「今の表示を含める」はチェックボックスで、既定はオフ。
- 選手カードが完走 / 周回遅れ / DNF / 順位確認不可の 4 状態で上記の表示になる。DNF で順位の数字が出ないこと、成績カードに推定値が出ないことをテストで確認する。
- 320px / 390px / 1366px で、成績カード 3 枚とグラフ種別タブ 5 つが 1 行に収まり、横スクロールが発生しない。
- 操作対象は 44px 相当で、フォーカスが見え、選択状態は色以外（太字・下線・帯・文字）でも分かる。
- `npm test`・`npx tsc --noEmit`・`npm run lint`・`npm run build` がすべて通る。

### 実装者に任せること

- 余白・角丸・影の細かい値（モックアップの値を目安にする）
- 追加するトークンの名前
- 既存の `SummaryCard` / `LapSummaryCard` を、まとめタブでどこまで成績カードと共通化するか

## Current design — Official category tab order (CAT-ORDER-1)

Status: APPROVED（2026-11-27）。collector の `fix/official-category-tab-order` で実装し、`main` に反映（2026-11-28、merge ea1a8d3d）。`#cat_tab` を文書順に読む `parseCategoryTabs` に置き換え、優先リストを削除（collector test 70・typecheck 通過）。全シーズンの discovery を `--force` で取り直し、229 大会中 21 大会の order が変わり、先頭が CK の大会は 0 件。本番で `KNS-267-004` の初期カテゴリーが E1 になることを確認。取り直しの途中で、2026-27 の 7 大会（TKI-267-001/002、CCM-267-001/003、KNS-267-001、SHN-267-001、CXK-267-003）の raceId が公式側で振り直されていた（旧 ID は 404）ことが分かり、利用者の判断で 7 大会のレースデータを新しい ID で取り直した（64 件）。races.json には参照されない旧 ID が 87 件残る（以前からの状態、今回は対応しない）

対象リポジトリ: `cyclocross-data-collector`（主）、viewer（本書の更新のみ）。

### 背景

- 利用者の指摘: 関西シクロクロスのカテゴリー選択で、キッズの `CK3` が先頭に来ていて不自然。利用者によれば、正しい順番は公式リザルトページのカテゴリータブに載っている。
- 確認した事実（2026-11-27）:
  - 公式ページの `#cat_tab` には全カテゴリーが公式の順番で並んでいる。表示中のカテゴリーは `<li class="selected"><span>E1</span></li>` で、リンクを持たない。例として `KNS-267-004` の順番は `E1 E2 E3 E4 W1 W2 W3 M1 M2 M3A M3B M4 A60-64 A65-69 A70-74 A75-79 J U17 U15 WU15 CK3 CK2 CK1 E5` である。
  - collector（`scripts/discover.ts` `findMeetEntry`）は、リダイレクトで開いたカテゴリーを先頭に置き、残りを `#cat_tab a` のリンク順に足している。そのため、表示中カテゴリーが本来どの位置にあったかが失われている。
  - その後 `orderCategoriesByOfficialPriority` が、全日本系の 12 ラベル（`ME1`〜`CK1`）だけを優先して並べ替える。12 ラベル以外は後ろに回るので、関西では `CK3/CK2/CK1` が先頭になる。2026-11-27 時点で、先頭が `CK3` の大会は 4 つある。

### 承認する変更

- collector は `#cat_tab li` を文書順に読み、その位置を `MeetCategory.order` とする。
  - `li.selected`（リンクなし）は、リダイレクト先の `raceId` と `#ec_name` の名前を、その位置に入れる。
  - `#cat_tab` から表示中カテゴリーを特定できない場合だけ、従来どおりリダイレクト先を先頭に置く。
- 固定の優先リスト `OFFICIAL_CATEGORY_PRIORITY` と、それによる並べ替えを削除する。2026-10-03「Official race-category priority」の設計は本設計で置き換える。
- viewer は変更しない。今までどおり upstream の `order` 順で表示し、先頭のカテゴリーを初期カテゴリーにする。AGENTS.md のルールもそのまま有効である。
- 既存の大会は、通常の discovery の範囲（直近 60 日）では再取得されない。そのため、全シーズンの大会について 1 回だけ discovery をやり直し、`meets.json` の `order` を書き換える。JSON の形、`raceId`、race JSON は変わらない。

### 受け入れ条件

- `KNS-267-004` の `order` が、公式タブと同じく `E1 … CK3 CK2 CK1 E5` の順になり、viewer の初期カテゴリーが `E1` になる。
- `MMJ-267-002`（リダイレクト先が `MM2+3`）でも、公式タブの順番どおりになる。
- 表示中カテゴリーがタブの途中にある HTML、先頭にある HTML、`#cat_tab` がない HTML について、collector のテストで順番を固定する。
- 全シーズンの再 discovery の後、`meets.json` の全大会で `categories` の件数と `raceId` の集合が変わっていない（`order` だけが変わる）ことを確認する。
- collector の `npm test` と `npm run typecheck` が通る。

## Current design — Device-optimized UI: mobile tabs and desktop two-column (UI-DEVICE-1)

Status: APPROVED（2026-11-27）。Phase 0（URL 書き換えの廃止・共有ボタン・トップ絞り込みの sessionStorage 化）を `feature/ui-device-phase0` で実装（2026-11-28）。test 257・typecheck・lint・build が通過。Preview で、グラフ種別タブの反応が約 280〜330ms → 32〜47ms になり `_rsc` 通信が 0 件になったこと、クエリ付き URL の再現とアドレスバーのクリア、カテゴリー変更時の既定選手の自動選択、共有パネル（既定オフ／オンでクエリ付き）、一覧へ戻ったときの絞り込みの保持、not-found 表示を確認。アプリ内ブラウザは clipboard-write が拒否されるため、コピー失敗時の代替表示のみ確認（実ブラウザでのコピーは実機確認で行う）。Phase 1（スマホの下部タブ、選手カード・成績カード、下線タブ、GitHub リンク削除、選手選択シートの廃止）を `feature/ui-device-phase1` で実装（2026-11-28）。test 283・typecheck・lint・build が通過。320px / 390px / 1366px で、初期タブがグラフ・テキスト入力へのフォーカスなし・結果の行タップでグラフタブの先頭へ・タブ往復でスクロール位置の復元・「変更」で結果タブ・横スクロールなし・PC 構成が変わらないことを確認。Phase 2（PC の 2 カラム: 左に sticky の結果表・右に分析、行クリックでスクロールしない、選択行の帯と「比較」タグ、比較範囲をグラフ種別タブの右端のメニューへ）を `feature/ui-device-phase2` で実装（2026-11-28）。test 291・typecheck・lint・build が通過。1024px / 1366px / 1920px と 390px で、行クリックで `scrollY` が変わらないこと、左カラムだけがスクロールすること、比較メニューの開閉（外側クリック・Escape・選手変更で閉じる）と「選手を指定」時に切れずに操作できること、スマホ構成が変わらないことを確認。左カラムの幅は 1024〜1279px で 340px、1280px 以上で 400px、1536px 以上で 420px（実装者の判断: 1024px で右カラムが 545px まで狭くなったため）。選択行の帯と「比較」タグは PC の左カラムだけに付ける。Phase 3（トップページ: 40 件ずつの一覧と「さらに表示」、日付の枠つきの行、スマホの固定された絞り込みバーと折りたたんだ選手検索、PC の 2 カラム）を `feature/ui-device-phase3` で実装（2026-11-28）。test 301・typecheck・lint・build が通過。390px と 1366px で、絞り込みバーの固定、選手検索の開閉（入力欄にフォーカスが移らない）、40 件表示と「さらに表示」、シーズン変更で 40 件に戻ること、PC の左カラムの固定を確認。Phase 4（入力方法に合わせた「タップ」/「クリック」の文言、タッチ端末での選択肢 44px、押したときの反応とタブの短いフェード（動きを減らす設定では止める）、画面構成に合った読み込み中の骨組み表示）を `feature/ui-device-phase4` で実装（2026-11-28）。test 310・typecheck・lint・build が通過。375px のタッチのエミュレーションで、文言が「タップ」になること、選択肢が 44px になること、タブにフェードが付くことを確認。UI-DEVICE-1 の全段階を実装済み（本番への反映は利用者の承認待ち）。

### 目的と背景

- 「作り込まれていて使いやすい」と感じられる viewer にする。PC はマウス操作、スマホは指での操作に合わせた構成にする。
- 2026-11-27 に本番を 375px（タッチ端末として動作させた状態）と 1366px で操作して、次の問題を確認した。
  1. スマホで「変更」から選手選択シートを開くと、検索欄に自動でフォーカスが当たる（`MobileRiderPickerDialog.tsx:60`）。実機ではキーボードが一覧を隠す。
  2. スマホのシートの中にある選手一覧が独立してスクロールし、ページのスクロールと取り合いになる。
  3. 結果表（64名で約 3,000px）がページの最下部に開き、「表で選手を選ぶ → グラフを見る」のたびに大きなスクロールが必要になる。
  4. カテゴリー選択（約 25 項目）の行間が狭く、指で押し間違えやすい。
  5. グラフの説明文が「クリック」「ホバー」というマウス向けの言葉で書かれている。
  6. PC はスマホの 1 列構成を横に伸ばしただけで、結果表がボタンの奥に隠れている。
  7. トップページは、最初の画面に大会一覧が出てこない。229 大会をすべて描画していて、ページの高さが約 18,000px ある。
- 利用者の判断: レース画面の「取得元データ (GitHub)」リンクは不要。

### 検討した案（利用者が B を選択）

- **A. 今の 1 列構成のまま問題箇所を直す**: リスクは小さい。ただし縦長ページの性質は残り、「よくできたアプリ」という印象までは届きにくい。
- **B. スマホは下部タブ、PC は 2 カラム（採用）**: スマホの標準アプリと同じ操作の型で、迷いにくい。画面構成とテストの書き直しが必要になる。
- **C. PC 版とスマホ版を完全に別々に作る**: 同じ機能を二重に作ることになり、保守コストが個人開発に見合わないため不採用。

### ゴール / 非ゴール / やってはいけないこと

- ゴール: スマホでは 1 画面 1 目的、操作は親指の届く画面下、スクロールは常に 1 方向・1 本にする。PC では結果表とグラフを同時に見られ、クリックしても画面が跳ばないようにする。
- 非ゴール: データの意味論（`lib/dataTransform.ts`）、グラフの種類・計算、JSON 契約、公開 route は変更しない。新しい production dependency は追加しない（シートやタブは既存の Base UI / shadcn 部品で作る）。
- やってはいけないこと: 既存の共有 URL（`category` / `rider` / `compare` / `fixed` / `tab` / `lap`）で同じ分析状態を開けなくなること。ホバーしないと見られない情報を作ること。色だけで状態を伝えること。勝手にキーボードを出すこと。スクロール領域を入れ子にすること（スマホ）。

### 画面の切り替え基準

- レイアウトの切り替えは画面幅で判定する: `lg`（1024px）以上を PC の 2 カラム、未満を下部タブとする。タブレットの縦向きはタブ側になる。既存の `useIsDesktopPresentation`（`min-width: 1024px`）をそのまま使う。
- 操作方法による出し分けは `@media (hover: hover) and (pointer: fine)` / `(pointer: coarse)` で判定する。対象は文言（「タップ」か「クリック」か）、行の高さ、ホバー表示の有無。（実装者の判断: 幅と入力方法は独立に判定する）

### スマホ（<1024px）のレース画面

```
┌──────────────────────────┐
│ ← 一覧  大会名（1行省略）│ ← 上部固定（既存の sticky を流用）
│ カテゴリー [E1        ▼] │
├──────────────────────────┤
│                          │
│   選択中タブの内容       │ ← ページ全体のスクロール 1 本のみ
│                          │
├──────────────────────────┤
│  結果  │ グラフ │ まとめ │ ← 下部固定タブ（高さ 56px + safe-area）
└──────────────────────────┘
```

- **結果タブ**: 絞り込み欄（自動フォーカスしない）と結果表。行をタップすると注目選手に設定して、グラフタブへ切り替える。比較範囲の既定 `±2` などの既存ルールは維持する。
- **グラフタブ**: 注目選手の表示（「変更」で結果タブへ移る）、比較する選手の設定、グラフ種別の切り替え（順位/差/周回/ラップ/周回位）、グラフ、選択中の周回の詳細。
- **まとめタブ**: `SummaryCard`、`LapSummaryCard`、ラップ詳細の表。
- 「変更」は結果タブへの移動に置き換え、`MobileRiderPickerDialog` を廃止する。選手選びの手段を結果表 1 つにまとめる。（実装者の判断: 選手を選ぶ方法が 2 つあると迷うため）
- 「比較する選手を名前で指定」など残るシートは、画面の高さいっぱいに開き、背景のスクロールを止める。シート本体だけがスクロールするようにして、入れ子のスクロールを作らない。開いたときは検索欄にフォーカスしない。
- 初期タブ: グラフタブ（利用者の判断）。大会一覧から開いた直後も、今と同じく自動で選ばれた選手のグラフを表示する。
- タブの状態は画面内の状態だけで持ち、URL には書かない（「URL と共有」を参照）。
- カテゴリーを変えたときは、今いるタブにそのまま留まる。（実装者の判断）
- グラフタブで、注目選手がいない、または分析できないとき: 既存の「注目選手を選択してください」「周回データがありません」などの表示に、「結果から選手を選ぶ」ボタン（結果タブへ移る）を加える。
- スクロール位置: タブごとのスクロール位置をメモリ上にだけ保持し、タブを切り替えたときに `window.scrollTo` で復元する。リロードや戻るでは復元しない。行をタップしてグラフタブへ移ったときは、先頭から表示する。（実装者の判断）
- 下部タブの高さ分だけ、ページの下端に余白を足す。フィードバック導線はヘッダーのまま変えない。
- 選択中の周回の詳細（`ChartDetailPanel`）はグラフタブに置く。ラップ詳細の表（`LapDetailDisclosure`）はまとめタブに置く。
- 「比較する選手を名前で指定」のシートは、上端に検索欄を固定し、その下の一覧だけをスクロールさせる。背景のページは止めるので、スクロールが入れ子にはならない。開いたときのフォーカスは見出しか閉じるボタンに置く（Base UI Dialog の初期フォーカス指定を使う）。
- 「結果表を表示・N名」ボタンと、結果表の折りたたみ（`mobile-disclosure`）はスマホでは廃止する。

### PC（≥1024px）のレース画面

```
┌───────────────────────────────────────────────────────┐
│ ← 一覧  大会名   カテゴリー [E1 ▼]   データ更新 / 公式リザルト↗ │
├──────────────┬────────────────────────────────────────┤
│ 結果表       │ 注目選手 / 比較する選手                │
│ （左に固定、 │ グラフ種別タブ                         │
│  表だけが    │ グラフ                                 │
│  スクロール）│ まとめ ｜ ラップサマリー               │
│              │ ラップ詳細                             │
└──────────────┴────────────────────────────────────────┘
```

- 左カラム（幅 360〜420px 程度）は結果表を `sticky` にし、高さは「画面の高さ − ヘッダー」とする。マウスホイール操作のため、PC では表の中だけのスクロールを許可する。
- 右カラムはページ全体のスクロールに乗せ、独立したスクロールは作らない。
- 行をクリックすると右カラムの分析だけが切り替わる。ページはスクロールしない（既存の分析領域への `scrollIntoView` やフォーカス移動は、PC では `preventScroll` にするか止める）。行はホバーで強調表示する。キーボード操作（Tab、Enter / Space で選択）は維持する。
- 「結果表を表示・N名」ボタンと、`desktop-disclosure` は廃止する。

### URL と共有（利用者の判断）

- 背景: 今は表示の変化（カテゴリー・選手・比較・グラフ種別・周回）のたびに `router.push` / `router.replace` で URL を書き換えている。2026-11-27 に本番で計測すると、グラフ種別のタブを押すたびにサーバーへの RSC 取得（`?_rsc=`、約 210〜270ms）が走っていた。押してから表示が切り替わるまで約 280〜330ms かかり、これが「ラグっぽさ」の原因である。
- 変更: レース画面の表示状態は React の state だけで持つ。操作中に URL を書き換えない（`router.push` / `router.replace` を使わない）。URL は `/race/[meetId]` のままにする。
- 既存の共有リンクとの互換: `category` / `rider` / `compare` / `fixed` / `tab` / `lap` 付きの URL を開いたときは、最初の 1 回だけ読み取って表示を再現する（既存の `lib/urlState.ts` の検証を使う）。読み取った後は、`history.replaceState` で `/race/[meetId]` に戻す（Next のナビゲーションは起こさない）。（実装者の判断: アドレスバーの表示と画面の状態を食い違わせないため）
- その結果、リロードすると表示は初期状態（先頭カテゴリー・自動選択の選手・グラフタブ）に戻る。ブラウザの戻るボタンは、大会一覧へ戻る。
- 共有ボタン: レース画面のヘッダーに「共有」ボタンを置く。押すと小さなパネル（スマホでは下からのシート）を開く。
  - チェックボックス「今の表示を含める」（既定はオフ。利用者の判断）。オンのときは今の `category` / `rider` / `compare` / `fixed` / `tab` / `lap` を付けたリンクを作る。オフのときは `/race/[meetId]` だけのリンクを作る。スマホの下部タブ（結果／グラフ／まとめ）の状態はリンクに含めない。
  - 「リンクをコピー」でクリップボードにコピーし、「コピーしました」と表示する（色だけに頼らずテキストで示す）。クリップボードが使えない環境では、リンクを選択可能なテキスト欄に表示する。
  - `navigator.share` が使える端末（主にスマホ）では「共有…」ボタンも出し、OS の共有シート（LINE・メッセージ等）を開く。（実装者の判断）
- トップページのシーズン・シリーズ絞り込みも、同じ仕組み（`router.push`）で URL を書き換えている。レース画面と同じ理由で、state だけで持つ方式に揃える。`?season=` / `?series=` 付きの URL は最初の 1 回だけ読み取る。絞り込みの状態は `sessionStorage`（キー `ajocc:home-filter`）に保存し、レース画面の「← 大会一覧」やブラウザの戻るでトップに戻ったときに復元する。同じタブの中でだけ有効とする。（実装者の判断: URL をやめても、戻ったときに絞り込みが消えないようにするため）
- SEO-RESULT-1 の「query の状態は別ページとして index しない・canonical は `/race/[meetId]`」とは矛盾しない。

### 共通の変更

- 「取得元データ (GitHub)」リンク（`RaceHeader.tsx`）を削除する。「データ更新」と「公式リザルト↗」は残す。
- グラフの説明文は入力方法に合わせて「タップ」か「クリック／ホバー」に切り替える（`lib/chartReadingGuide.ts` 周辺）。
- カテゴリー選択の各項目は、`pointer: coarse` のとき高さ 44px 以上にする。
- 押したときの反応（`active:` の状態）を、タブ・行・ボタンに付ける。タブを切り替えるときの動きは短いフェードだけにして、`prefers-reduced-motion` では動きを止める。
- 読み込み中は既存の loading 表示を、画面構成に合った骨組み（スケルトン）表示にする。エラー / not-found / 分析不可の表示と、再試行・一覧へ戻る導線は維持する。

### トップページ

- スマホ: 見出し（`h1`）と説明は短くして残す（SEO-RESULT-1 の要件を維持）。その直後に大会一覧を置く。シーズン・シリーズの絞り込みは 1 行にまとめ、一覧の上に固定する。「選手から探す」は折りたたんで、一覧の上に 1 行のボタンとして置く。
- PC: 左に絞り込みと選手検索、右に大会一覧の 2 カラムにする。
- 大会一覧は最初に 40 件を表示し、末尾に「さらに表示（残り N 件）」ボタンを置く。絞り込みを変えたら 40 件表示に戻す。40 件は絞り込み後の件数に対して数える。選手検索の結果には上限をかけない。表示件数は URL に保存しない。（実装者の判断: 18,000px のページを避けるため。月ごとの見出しは今回は入れない）

### 進め方

作業ブランチで次の段階ごとに Preview URL を発行し、利用者がスマホ実機で確認してから次の段階へ進む。最後にまとめて `main` にマージする。

0. 先行して出す: URL 書き換えの廃止と共有ボタン（ラグの解消。画面構成を変える前でも効果が出る）。collector 側の CAT-ORDER-1 は別リポジトリなので、並行して進める
1. スマホのレース画面: 下部タブ、自動フォーカスと入れ子スクロールの解消、GitHub リンクの削除
2. PC のレース画面: 2 カラム、結果表の固定
3. トップページ: 構成の並べ替え、「さらに表示」、PC の 2 カラム
4. 仕上げ: 押したときの反応、文言の出し分け、スケルトン、カテゴリー選択の行の高さ

### 受け入れ条件と検証

- 既存の共有 URL（クエリ付き）を開くと、同じカテゴリー・選手・比較・グラフ種別・周回が表示され、アドレスバーは `/race/[meetId]` になる。
- 操作中に `?_rsc=` の通信が発生しない。グラフ種別タブを押してから表示が切り替わるまで 100ms 未満になる（本番 Preview で計測）。
- 共有ボタンで「今の表示を含める」をオンにしてコピーしたリンクを開くと、同じ表示が再現される。オフにした場合は `/race/[meetId]` だけのリンクになる。
- スマホ幅: シートやタブを開いてもテキスト入力にフォーカスが移らない。スクロールできる領域はページ（またはシート本体）の 1 つだけ。結果タブで行をタップすると、グラフタブで注目選手が切り替わる。
- PC 幅: 行をクリックしても `scrollY` が変わらず、右カラムだけが更新される。
- 320px / 375px / 768px / 1366px で、主要情報と操作が使える。操作対象は 44px 相当で、フォーカスが見え、色だけで状態を伝えていない。
- `RaceHeader` に GitHub へのリンクが出ない（テストで確認）。
- `npm test`・`npx tsc --noEmit`・`npm run lint`・`npm run build` がすべて通る。
- 各段階で、アプリ内ブラウザのエミュレーションと、利用者のスマホ実機の両方で確認する。

### 実装者に任せること

- タブバーとシートの具体的な部品構成（Base UI の Tabs / Dialog の使い方）
- 左カラムの正確な幅、余白、アイコンの有無
- 既存テストの書き換え方。古い構成を前提にしたテストは、新しい構成の観測可能な挙動に合わせて更新する

## Current design — Collector commits only on data change (COLLECT-NOOP-1)

Status: APPROVED — IMPLEMENTED (2026-11-27). collector の test（67）・typecheck、Worker の test（13）が通過。実データで `discovery-failures.json` が 947 件 → 29 件に正規化されること、公式サイトから再取得した 2 レースが「内容同一」と判定されることを確認。本番での効果（コミット削減）は次のレース週末に履歴で確認する。

対象リポジトリ: `cyclocross-data-collector`（主）、viewer（本書の更新のみ）。

### 背景（2026-11-14〜25 の bot コミット実測）

- 168 件中、レース結果・大会一覧などの実データが変わったのは 17 件。残りは時刻だけの変更。
- 原因 1: 直近 14 日のレースを毎時再取得し、内容が同じでも `RaceResult.updatedAt`（取得時刻）を書き換える。1 回あたり約 116 ファイル。
- 原因 2: `site-metadata.json` を成功した毎回の実行で更新する（2026-09-22 の設計で意図した仕様）。
- 原因 3（不具合）: `discovery-failures.json` が前回の記録に同じ失敗を重複除去なしで追記している。947 件中ユニークは 29 件で、`CXK-267-001 categories-missing` だけで 492 件。

### 承認する意味の変更

- `RaceResult.updatedAt` は「そのレースの内容が最後に変わった時刻」とする。再取得して内容（`updatedAt` を除く）が同じなら、既存ファイルを書き換えない。
- `site-metadata.json` の `updatedAt` は「collector のデータが最後に変わった時刻」とする。データに変化がない実行ではコミットしない。2026-09-22 設計の「no-op の実行でも進める」は本設計で置き換える。
- viewer の表示文言「データ更新: …」はこの意味と一致するため変更しない。collector の稼働確認は GitHub Actions の実行履歴と Cloudflare Worker のログで行う。
- `discovery-failures.json` は同じ失敗を 1 件として保持する（記録内容全体で重複除去）。既存の重複は次回実行時に解消される。

### 変更内容（collector）

1. `scripts/collect.ts` `collectRace`: 解析結果と既存の `data/race-{raceId}.json` を `updatedAt` を除いて比較し、同一なら書き込まない。新規・変更時は従来どおり書き込む。
2. `scripts/discover.ts`: `sortFailures` の前に記録全体の JSON 表現で重複を除去する。
3. `.github/workflows/collect.yml` のコミット手順: `site-metadata.json` 以外の生成物を stage し、差分がなければコミットせず正常終了する。差分があるときだけ `site-metadata.json` を加えてコミット・push する。
4. `README.md` の `site-metadata.json` の説明を「最後にデータが変わった日時」に更新する。

変わらないもの: JSON 契約（`MeetEntry` / `RaceResult` 等）、ファイルパス、収集対象と頻度、Worker、viewer のコードと route。新しい依存は追加しない。

### 受け入れ条件と検証

- 同一 HTML を 2 回収集しても race JSON のバイト列が変わらない。内容が変われば `updatedAt` を含めて更新される（collector テストで確認）。
- 重複した失敗記録を含む入力から、重複のない `discovery-failures.json` が生成される（テストで確認）。
- workflow: 生成物に差分がない実行ではコミットが作られない。差分がある実行では `site-metadata.json` を含めて 1 コミットになる。
- collector の `npm test`、`npm run typecheck`、Worker の `npm test` が通る。
- デプロイ後の次のレース週末に、データ変化のない時間帯のコミットが発生しないことを履歴で確認する。

## Current design — SEO discoverability and official result links (SEO-RESULT-1)

Status: APPROVED — IMPLEMENTED AND VERIFIED (2026-11-09)

### Goal

Help search engines and visitors understand that the viewer contains AJOCC
cyclocross results and lap-time graphs, and make the selected category's
official AJOCC result page easy to reach.

### Approved semantics

- The root metadata uses a descriptive Japanese title and description. Home
  HTML includes a server-rendered `h1` and one explanatory sentence that
  naturally mention AJOCC cyclocross results and lap-time graphs. Interactive
  filters, rider search, and meet listing remain client-driven.
- Home retains one `h1`; the meet-list section heading becomes a subordinate
  heading. Existing listing labels and controls keep their meaning.
- `/race/[meetId]` generates a title and description from validated meet
  metadata. Query-string category and rider analysis state do not create
  separate indexed pages or alter the canonical meet URL.
- `sitemap.xml` lists `/` and one `/race/{meetId}` route for each current meet.
  `robots.txt` allows crawling and names the sitemap. The sitemap does not
  list query-state variants, APIs, feedback, or not-found routes.
- For a selected category, build the official source URL as
  `https://data.cyclocross.jp/race/{raceId}`. This is the same route the
  collector uses to fetch the official category page. The viewer accepts the
  link only when `raceId` contains ASCII digits; it does not trust arbitrary
  external URLs from JSON or add a field to the JSON contract.
- Show `公式リザルト` beside the existing collector JSON link in the
  non-sticky provenance row. Keep the two destinations clearly distinct. The
  official link is visible at mobile widths, has a touch-sized target and
  keyboard focus, and opens a new tab with safe external-link attributes.
- The official source link does not claim that viewer-side analysis is an
  official result. Keep the existing explanatory note and all race semantics.
- No collector, upstream contract, route, query key, chart, or analysis
  behavior changes. No new dependency is required.

### Acceptance and verification

- The initial home HTML contains the descriptive `h1` and introduction before
  client-fetched meet data is available.
- The root and meet-specific metadata use accurate Japanese titles and
  descriptions. Meet metadata reflects the meet name/date without adding
  category-query variants.
- The sitemap contains the production home URL and each current meet route;
  the robots response points to it.
- A numeric selected-category `raceId` resolves to the collector's exact
  official source route. The link changes with category selection; malformed
  IDs omit it.
- The separate GitHub JSON link remains distinct. At 320px and 390px the
  official link is visible, keyboard accessible, and does not cause horizontal
  overflow.
- Focused metadata, sitemap, and source-link regressions pass, along with the
  required full test, typecheck, lint, production build, and independent
  review.

## Current design — Per-lap lap-time ranking chart (LAP-RANK-1)

### Goal

Add a chart that shows each displayed rider's rank by measured lap time at each
lap against the full race field, so lap-level speed can be compared with race
position and time.

### Approved semantics

- Add a `ラップ順位` chart tab using the existing `tab` URL parameter. The
  accepted value is `lap-rank`; existing values and the default `rank` remain
  unchanged.
- At each lap, rank every rider in the race that has a valid measured lap time
  for that lap. The fastest time is rank 1. Equal measured times share
  competition rank (`1, 1, 3`). The chart plots the selected rider and current
  comparison riders at their ranks within that full race field.
- Use the existing valid-timed-lap rule after race analysis normalization:
  `lapTimeSec > 0`, a finite value, and either lap 1 or a valid preceding
  checkpoint. Duplicate, invalid, missing, aggregate, and post-finish values
  are not ranked or inferred. A DNF contributes only its valid measured laps.
- Include a measured lap 1 in the relative rank chart. The existing
  first-lap display adjustment applies only to the absolute lap-time chart.
- Draw rank as a reversed, integer vertical axis with `stepAfter` lines and
  `connectNulls={false}`. Smaller rank values appear higher. Do not connect a
  rider across a missing lap.
- The tooltip and selected-lap detail show each displayed rider's lap-time
  rank within the full race field; they do not substitute checkpoint rank.
- The series key and chart reading guide continue to identify the selected
  rider and current comparison riders. The other race riders contribute to
  ranking but are not added as chart lines.
- No source JSON, collector contract, official result, status, new dependency,
  route, or query key changes. The existing `tab` value is extended by one
  accepted value.

### Acceptance and verification

- The fifth tab renders the per-lap lap-time rank chart and can be restored by
  `?tab=lap-rank`; invalid tab values still use the current safe default.
- Each lap is ranked independently from valid timed laps of all race riders.
  Displayed riders receive their full-field positions. Ties share competition
  rank and following ranks skip the tied positions.
- Missing or invalid timed laps have no point in the chart or rank in the
  detail; the chart does not bridge the gap. Lap 1 remains eligible even when
  the absolute lap-time chart omits it from its display scale.
- The selected-lap detail and tooltip show this chart's rank, not checkpoint
  rank. Existing chart tabs, URL history, DNF/lapped meaning, and responsive
  layout remain valid.
- Focused regressions and `npm test`, `npx tsc --noEmit`, `npm run lint`,
  `npm run build`, `git diff --check`, and desktop/mobile viewport smoke checks
  pass.

## Current design — automatic irregular checkpoint correction (2026-10-11)

### Goal

Automatically detect clear checkpoint outliers so rank, gap, and lap-time
analysis compare the same physical race laps, including in races that have not
been listed in advance. Keep every correction in the viewer's derived analysis
and leave source data and official results untouched.

### Approved semantics

- The detector uses the median of positive valid single-lap times
  (`getValidTimedLaps`) as a robust typical-lap reference. A first checkpoint
  recorded after lap 1 is cumulative evidence, not a measured lap time, and is
  excluded from this reference. It considers a value a clear duration outlier
  only below one quarter or above 1.75 times that median; an extreme duration
  alone is not enough to change a checkpoint.
- An outlier is corrected only when its cumulative time uniquely matches the
  median cumulative-time profile of an adjacent race lap, the complete rider
  sequence supports the same one-lap offset, and the transformed sequence is
  strictly increasing. Match tolerance reflects field spread but is capped at
  half a typical lap; the same checkpoint must not also match its raw lap. If
  field evidence is too small, the match is ambiguous, or the sequence is
  inconsistent, the viewer preserves the original record.
- A tiny duplicate checkpoint is removed from derived analysis only when its
  cumulative increment is also an outlier, it maps to the same physical lap as
  its neighboring checkpoint, and subsequent checkpoints consistently align
  one lap earlier. A long initial aggregate checkpoint can align one lap later;
  it remains available for rank/gap at that checkpoint but is not treated as a
  single-lap time.
- These rules detect the current case in race `28320`: 麻生 裕也
  (`CCH-178-0055`, final position 2) aligns one lap later; 谷田 映広
  (`KNS-000-4686`, final position 3) has a tiny duplicate-like checkpoint
  removed and subsequent checkpoints align one lap earlier. They apply to any
  race with the same clear, uniquely verifiable pattern; no race or rider ID
  must be added to a hard-coded exception list.
- For a race where a correction is applied, checkpoint rank is recalculated
  across all riders by cumulative time at each aligned lap. The gap chart
  compares existing cumulative times only at matching aligned laps. Only the
  rider with the detected irregular record has its checkpoint sequence
  adjusted; other riders' source records are not changed.
- Lap-time calculations require a positive measured single-lap duration and
  an aligned preceding checkpoint. Aggregate, removed, missing, duplicate,
  invalid, or unmatched values remain unavailable and are not inferred.
- The aligned data feeds rank and gap charts and details, lap and pace charts
  and details, lap-detail rows, lap-time summaries, maximum lap-loss
  comparisons, and race-story analysis. Race-story pace uses the same aligned
  checkpoint and timed-lap numbers.
- The viewer does not move a time from one rider to another or rewrite source
  records. Official final positions and result rows are calculated from the
  raw race checkpoints and remain unchanged; races without a confirmed
  automatic correction keep their existing analysis.
- A visible race-level explanation names every automatically corrected rider
  and states that rank/gap use aligned laps and corrected riders' timed analysis
  starts at lap 3.

### Data flow and compatibility

```text
RaceResult.raceId + Rider.riderId
  -> automatic outlier detection / conservative lap-number mapping
  -> aligned per-lap checkpoints -> derived ranks and gaps
  -> charts / details / lap-time summaries / race-story analysis
RaceResult raw laps -> official results and source data (unchanged)
```

This is viewer-side presentation and analysis logic only. The collector,
`RaceResult`/`Rider`/`LapRecord` contracts, routes, URL state, official final
positions, result status, and source JSON remain unchanged. No dependency is
added.

### Acceptance and verification

- In race `28320`, only the two riders with confirmed outlier sequences have
  their derived checkpoints aligned; every other rider's lap numbers and times
  retain their source values. The same detector applies to other races without
  registering riders or race IDs.
- Recomputed per-lap ranks use all valid aligned checkpoints in the corrected
  race; gaps use cumulative times at matching aligned laps. For every rider
  whose sequence is corrected, lap-time and pace analysis starts at aligned lap 3. Their earlier cumulative checkpoints remain available for rank and gap.
- All chart details, lap details, summaries, and race-story facts use the same
  aligned checkpoints. Official final positions and raw source values remain
  unchanged.
- A regression for another race can be handled without registering a new
  race/rider exception. No time is transferred between riders.
- The analysis surface visibly explains the exclusion when either affected
  rider is included.
- Focused regressions and the full viewer test, typecheck, lint, build, and
  diff checks pass before release; production-browser smoke runs against the
  new deployment.

## Current design — Official race-category priority (2026-10-03)

### Goal

Make the viewer's category selector and omitted-category default follow the
stable official AJOCC class priority instead of whichever category the
official meet URL redirects to.

### Approved semantics

- Recognized classes use this order: `ME1`, `ME2`, `ME3+4`, `WE1`, `WE2`,
  `MM1`, `MM2+3`, `MU17`, `MU15`, `CK3`, `CK2`, `CK1`.
- The collector assigns zero-based `MeetCategory.order` after collecting the
  redirect-selected category and linked categories. Recognized classes use
  the priority above; unrecognized labels follow them in their existing
  source-relative order.
- The viewer continues to sort and default by upstream `order`; no viewer
  route, URL key, or data shape changes.
- For `MMJ-267-002`, `ME1` becomes the first category and therefore the
  default. The supplied rider `MMJ-234-3001` belongs to `MM2+3`; when this
  query omits `category`, the existing validation clears that rider in the
  default `ME1` race. An explicit `category=28131` continues to select
  `MM2+3`.

### Data flow and compatibility

```text
official meet/category pages -> collector category priority -> meets.json
                                                         -> viewer selector/default
```

The `MeetEntry` JSON shape and race-data ownership remain unchanged. Existing
category and rider validation remains authoritative. A category URL explicitly
present in a link continues to select that category.

### Acceptance and verification

- The collector orders the target meet as
  `ME1 → ME2 → ME3+4 → WE1 → WE2 → MM1 → MM2+3 → MU17 → MU15 → CK3 → CK2 → CK1`.
- Unknown labels retain their source-relative order after recognized labels.
- The generated `meets.json` for the current season starts the target meet at
  `ME1`; the viewer's first-category behavior then selects `ME1`.
- All 12 target category race IDs have corresponding collected race JSON so
  each displayed category can load its results.
- Collector tests/typecheck, viewer tests/typecheck/lint/build, and diff checks
  pass. The collector data is published and verified on the production viewer;
  no viewer-code deployment is needed because it reads collector JSON at
  runtime.

Completed locally: the collector test suite (63 tests) and typecheck passed;
the viewer test suite (211 tests), typecheck, lint, production build, and diff
check passed. Current-season discovery wrote `MMJ-267-002` with `ME1` first.
Collection created the three missing target race JSON files. It also exposed
21 missing files across two other current-season meets just refreshed by
discovery; follow-up collection created those files. All three refreshed
meets now have race JSON for each category, and the final inventory has no
failures. One unrelated `CXK-267-001` category-discovery failure was recorded
as non-blocking. Collector commit `bba1669` is on `origin/main`; the production
viewer shows `ME1` as the default and the approved full category order. An
explicit `category=28131` URL still loads 荒木 肇 in `MM2+3`.

## Current design — Inflated first-lap lap-chart presentation (2026-09-24)

### Goal

Keep a long start section in the source measurements while preventing a
race-wide inflated first lap from compressing the useful lap-2-and-later
variation into a visually flat line.

### Approved semantics

- The viewer uses only `dataQuality: "ok"` riders with a valid measured lap 1
  and at least two valid measured laps from lap 2 onward.
- For each eligible rider, it calculates `lap 1 / median(lap 2+)`.
- The adjustment activates when there are at least three eligible riders, the
  median ratio is at least `1.6`, and at least `75%` of eligible riders have a
  ratio of at least `1.5`.
- When active, `LapTimeChart` omits only the lap-1 series values. The official
  race lap axis remains unchanged, so lap 1 remains selectable in the detail
  panel and is not connected to lap 2 by a line.
- The raw measurement is never rewritten or removed from `RaceResult`, lap
  detail, or lap summary/statistics. The chart includes a visible explanation
  that lap 1 is excluded from the comparison display because of the start
  section.

### Data flow and compatibility

```text
RaceResult -> getLapTimeChartPresentation -> ChartTabs -> LapTimeChart
           \-> existing raw lap detail/statistics remain unchanged
```

This is viewer-side presentation logic only. `MeetEntry`, `RaceResult`,
`Rider`, `LapRecord`, routes, URL state, ranking/gap/pace charts, error
semantics, and the upstream collector contract remain unchanged. Normal races,
small samples, isolated first-lap outliers, missing laps, and quality-error
riders keep the existing display behavior.

### Acceptance and verification

- A race-wide start-section pattern is detected by pure transform tests.
- Normal races, isolated outliers, and insufficient samples do not trigger it.
- The chart keeps the official lap axis, omits only first-lap series values,
  and visibly explains the adjustment.
- Existing raw first-lap detail remains selectable and measurable.
- `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build`, and
  `git diff --check` pass locally.

## Current design — Hourly external collection trigger (2026-09-22)

### Goal

Move the race-data collection trigger from GitHub Actions' `schedule` event to
an independent Cloudflare Worker. Keep the last successful collector run time
visible on the home page, including after a successful run that finds no new
race data.

### Current collection window (approved 2026-10-06)

For each date in the official `race_days.json` calendar, the hourly Worker
dispatches collection on that JST calendar date and the next two JST calendar
dates (D0 through D+2, three dates inclusive). It derives today from the
scheduled event in `Asia/Tokyo`, forms a deduplicated union of the date windows,
and dispatches at most once per hourly slot. This allows results posted up to
two calendar days after a race to be collected without adding another Cron
Trigger or changing the collector workflow. A viewer page that is already open
does not poll the new dataset; loading the page again fetches current data.

### Approved architecture and data flow

The collector keeps `race_days.json` as the date source. The Cloudflare Worker
runs every hour and, on an official race day or either of the next two
calendar days, dispatches the collector workflow for every JST hour from
00:00 through 23:00.
Non-covered dates are skipped by the Worker. The collector workflow retains
manual `workflow_dispatch`, removes its GitHub `schedule`, and uses a bounded
GitHub Actions queue so a run that takes longer than an hour does not replace
the next pending run. Each successful discovery and collection command writes
the small `site-metadata.json` artifact with one UTC ISO 8601 `updatedAt` value,
including when no new race data is available. A failed workflow does not publish
the staged metadata.

The viewer fetches `site-metadata.json` independently of `meets.json`. The
metadata request is optional: a failure produces `更新日時不明` while the
existing meet list remains available. The home page formats the value with the
existing Asia/Tokyo helper. Race pages continue to show each selected race's
existing `RaceResult.updatedAt`.

```text
monthly calendar update -> race_days.json
Cloudflare Worker hourly -> race-day/D+1/D+2 check -> workflow_dispatch
GitHub Actions queue -> discover/collect -> site-metadata.json
site-metadata.json + meets.json -> viewer useMeetData -> home freshness label
```

### Compatibility boundary

This is an additive cross-repository artifact. `MeetEntry`, `RaceResult`, rider
and lap contracts, routes, URL state, race freshness display, and error
semantics remain unchanged. No new dependency or viewer-side scraping path is
introduced. The detailed design is recorded in
`docs/superpowers/specs/2026-09-22-external-collector-trigger-design.md`.

### Acceptance and verification

- Cloudflare invokes the Worker hourly. A single official race date has up to
  24 collection dispatches on each of D0, D+1, and D+2 (72 hourly slots total);
  overlapping date windows are deduplicated.
- A covered hourly dispatch remains pending in the GitHub Actions queue when a
  previous collection is still running, up to the configured queue limit.
- Every successful collector run, including a no-op run, advances
  `site-metadata.json`; a failed workflow does not publish it.
- Home freshness is visible in JST and is non-blocking when metadata is absent
  or invalid.
- Collector and viewer tests, type checks, lint, build, and diff checks pass.

Deployed 2026-10-06: collector commit `42194ece` is active at 100% in
Cloudflare Production (Worker version `43ac6f03`). The deployed Cron is still
`0 * * * *` UTC. Cloudflare reports 24 invocations, 6 ms CPU time, and zero
errors in the last 24 hours. Local verification passed: Worker tests (13),
collector tests (63) and typecheck, viewer tests (211), typecheck, lint,
production build, and diff checks. The first post-deploy D+2 dispatch had not
occurred yet when deployment was checked.

## Current design — Derived rank percentage (2026-09-23)

### Goal

Show the same integer `順位%` that the official result page exposes, in
addition to the existing numeric rank. This is a viewer-derived presentation
value; no collector fetch or upstream JSON contract change is required.

### Approved semantics

- The denominator is `race.riders.length`, which matches the accepted starter
  rows in the current viewer contract: DNS and other unsupported numeric-less
  rows are absent, while literal DNF rows remain included.
- For a valid numeric `finalPosition` on a `finished` or `annotated-rank` rider,
  the viewer computes `floor(finalPosition / race.riders.length * 100)` and
  renders the integer with `%`.
- `annotated-rank` keeps its opaque official label (for example `80%Out`),
  while its numeric prefix supplies the rank percentage. DNF keeps its
  existing non-ranking presentation and receives no rank percentage. DNS has
  no viewer rider row and therefore receives no rank percentage.
- Invalid, non-positive, or out-of-range numeric positions produce no derived
  percentage rather than a fabricated value.

### Presentation and compatibility

The results table adds one focused `順位%` column beside `順位`; no other
result fields are added. Numeric columns (`順位`, `順位%`, and `結果`) are
right-aligned, while textual columns (`選手` and `状態`) are left-aligned in
both headers and rows. The selected rider's summary repeats the percentage
only inside the existing rank block. Existing status, lap, chart, route,
error, security, and mobile overflow semantics stay unchanged. Tests cover the
source examples, cutoff annotations, DNF omission, invalid numeric boundaries,
and the results-table alignment contract.

## Historical design record — DATA-1 Three-Season Historical Data Expansion (2026-09-12)

### Goal

Extend the source-backed viewer so the current Cyclocross season and the two
immediately preceding seasons are fully navigable through event, category,
results, rider, and lap analysis flows. The target seasons are determined from
the official `data.cyclocross.jp/meet` season selector and normalized to the
collector's existing `YYYY-YY` season identifier; calendar years are not used
as a substitute.

The confirmed source season labels are `2023-24`, `2024-25`, and `2025-26`.
The current production baseline is the collector's `meets.json` with one
season, 66 events, and 1,192 category races. The source inventory will be
recorded before import and the final report will record before/after counts.

### Non-goals

- No redesign of layout, charts, controls, navigation, disclosure behavior,
  colors, spacing, typography, mobile layout, rider search presentation, or
  result-table presentation.
- No new scraping path in the viewer and no direct browser access to the
  official source. The existing collector repository remains the acquisition
  and normalization boundary.
- No invented race IDs, season IDs, lap values, rankings, DNF/DNS/DSQ values,
  or missing historical data.
- No deletion, reset, or overwrite of unrelated dirty work in either
  repository.

### Approved architecture and data flow

```text
official data.cyclocross.jp season selector
  -> collector season-aware discovery (source option value -> YYYY-YY label)
  -> stable meet/race maps (idempotent merge)
  -> collector race HTML parser and existing normalized RaceResult contract
  -> generated meets.json / races.json / data/race-*.json / rider index
  -> viewer runtime fetch of meets and selected race JSON
  -> viewer rider-search API fetches the generated rider index, with a
     compatibility fallback to the existing bounded race scan
```

The collector will discover a requested historical season by reading the
official selector options rather than hard-coding an assumed numeric season
identifier. Existing `meetId`, category `raceId`, and rider `riderId` values
remain the only stable identity keys. Existing uncommitted collector changes
for `--season`/`--meet` collection are in scope and must be preserved while
the season-aware discovery and validation are added.

The viewer's public contracts remain unchanged: `MeetEntry`, `RaceResult`,
`Rider`, `LapRecord`, the race URL contract, data-load error kinds, official
lap-axis behavior, and existing DNF/lap-down semantics. A generated rider
index is an additive source artifact, not a replacement for race data. The
viewer continues to fetch only the selected race for analysis; it never sends
all historical lap payloads to the initial page.

### Inventory and collection behavior

Before collection, the inventory records season, source season option value,
series, event ID, date, event name, category/race ID, category name, result
availability, and lap-data availability. Collection uses bounded concurrency,
stable-ID maps, and successful-output retention so reruns do not duplicate
events, races, riders, or generated index entries. A source result page with
valid result rows but no usable lap checkpoints is retained as result-only;
source absence or an invalid page is reported as an unavailable/failed source,
not silently converted into an empty successful result.

### Historical compatibility and semantics

The existing parser remains authoritative for status and timing semantics:
DNS rows remain absent when the source has no result row, DNF rows retain the
post-finisher internal position convention, lap-down is distinct from DNF,
missing or duplicate checkpoints are not inferred, and the official race lap
axis is not derived from a selected rider's completed laps. Historical parser
compatibility tests cover old table shapes, missing lap values, start-at-lap-2
tables, result-only races, DNF, lap-down, duplicate/invalid values, and stable
IDs.

### Rider search and performance

The generated rider index contains one stable rider entry with bounded,
deduplicated appearances keyed by meet/category/race IDs. Search matches both
normalized rider ID and name and returns the existing appearance-to-race URL
shape. The route caches the index using the existing runtime cache boundary;
if the additive index is unavailable during rollout, the existing bounded scan
remains the compatibility path. The home page still fetches only the meet
index and the race page only the selected category JSON.

### Validation and acceptance criteria

1. The exact three source seasons appear in the viewer and filter correctly by
   season, series, clear, reload, back, and forward.
2. Every imported event has metadata and every imported category has a stable
   race ID; representative events from all three seasons open with results.
3. Lap analysis works when valid lap data exists and remains safely unavailable
   when the source has result-only data.
4. Historical rider IDs/names are searchable and link to the correct season,
   event, category, and rider analysis without display-name key collisions.
5. Existing current-season fixtures `CCS-256-003`, `KNS-256-010`, and
   `KNS-256-011` retain race lap counts and P2 gap semantics.
6. Data validation reports unique IDs, valid positive lap numbers, no duplicate
   result rows, valid rank ordering where source data permits it, and race-axis
   counts that are not inferred from lap-down or DNF riders.
7. Collector and viewer tests, type checks, lint, build, `git diff --check`,
   representative browser checks, and production smoke checks pass.

### Repository boundaries and delivery

- Collector repository: season-aware discovery, generated inventory/index,
  parser compatibility checks, historical normalized race data, and collector
  tests.
- Viewer repository: additive data-source/index integration where needed,
  historical regression tests, DATA-1 report, and no UX redesign.
- Existing user changes are preserved. Commits and pushes are separate per
  repository, and the viewer deployment is verified only after the collector
  data is available from its pushed `main` branch.

### DATA-1 specification resolutions

1. **Season resolution:** `discover --season YYYY-YY` first fetches the
   official season selector, requires exactly one matching label and a non-empty
   option value, and fetches that option value. Missing, duplicate, or renamed
   options fail the command; no date-range fallback is used for an explicit
   season. The event date-derived season remains a consistency check and the
   selector label is the stored canonical season string.
2. **Reruns and upstream load:** historical `--season` and `--meet` collection
   skips an existing valid race file by default and only retries missing or
   invalid files. `--force` is the explicit refresh escape hatch. Generated
   arrays and indexes are deterministic; `updatedAt` may change only for a
   forced re-collection. This makes normal reruns byte-stable and avoids
   unnecessary upstream requests.
3. **Result-only races:** a successfully fetched result page with accepted
   result rows and no valid lap checkpoints is a valid `RaceResult` with the
   existing `riders` rows, empty `laps` per rider, and no inferred lap axis.
   The viewer therefore shows the existing results and analysis-unavailable
   state. It is not treated as a network or parser failure. A fetched page with
   no accepted result rows is retained as an explicit `unavailable` inventory
   category (the source has no usable result rows), not as a fabricated
   result-only race; only missing/invalid normalized files or integrity
   violations block the strict release validator.
4. **Unsupported source statuses:** the existing contract remains
   `finished | dnf`. Numeric ranks and literal `DNF` continue to be parsed;
   DNS, DSQ, OTL, and unknown status rows are not mapped to either status and
   are excluded from `riders`, with their counts recorded in inventory
   diagnostics. No unsupported status is silently presented as a finisher or
   DNF.
5. **Lap-axis compatibility:** the parser's existing official metadata axis is
   authoritative when present. Historical pages may fall back to the ordered
   lap-table header axis, but never to a selected rider's completed laps. If
   metadata is shorter than the numbered timing header, the numbered header
   is retained so measured checkpoints are not truncated. If neither exists,
   `raceLapNumbers` is omitted and no synthetic axis is generated; result rows
   remain available when valid.
6. **Missing rider links:** when the source has no stable `/racer/` link, the
   collector assigns a deterministic race-scoped ID using the race ID and
   source row ordinal. The display name is never used as the primary key.
   Such entries remain usable inside their race, while cross-race rider
   aggregation is limited to stable source IDs.
7. **Generated artifacts:** the collector owns two deterministic root files:
   `inventory.json` (source/event/category availability and aggregate counts)
   and `rider-index.json` (version 1, stable rider entries and bounded
   appearances). Both are staged with generated race data and are required for
   a historical release. The viewer fetches `rider-index.json` first and uses
   the existing bounded scan only when the additive index is missing or fails
   validation; it does not merge stale index and live-scan results.
8. **Failures and release gate:** collection and validation retain structured
   required failures in `inventory.json`; source-listed events that redirect
   back to the list without race detail are retained in the additive
   `discovery-failures.json` diagnostic as non-blocking source limitations.
   Successful files remain on disk for resumable local reruns, and a DATA-1
   release push is blocked until the requested three-season inventory has zero
   unresolved required failures. Legitimate result-only and source-unavailable
   categories are not parser failures.
9. **Cross-repository release order:** the collector implementation and
   generated data are committed and pushed first. The raw GitHub URLs are then
   verified for `meets.json`, `inventory.json`, `rider-index.json`, and
   representative races. Only after that does the viewer commit and push its
   index integration/report, followed by Vercel deployment and production
   smoke checks. The DATA-1 report records both commit SHAs and any non-task
   dirty files left untouched.

## Current design — RACE-STORY-1 measured race narrative

Status: COMPLETE — verification and independent review passed

### Goal

Add a compact `レース展開` section beneath the existing three-metric result
summary inside `SummaryCard` in the analysis workspace. It gives the selected rider one short, numeric,
evidence-backed description of how their rank changed in relation to their
lap pace and that of nearby competitors. The card is an entry point to the
existing rank and lap charts; it does not replace them or claim an unmeasured
cause such as a crash, mechanical problem, or illness.

### Scope and presentation

- The card is shown whenever a selected rider has enough valid measured data
  to create a narrative, including a `dnf` rider and an `annotated-rank`
  rider whose source label may contain an opaque notation such as `LapOut`.
- It has three compact items: `最高順位`, `最大の順位変化`, and `レース展開`.
  The first two expose lap number and rank-change count; the third is one
  sentence that includes the net rank change when one is measurable.
- Example: `順位を4つ上げました。周囲との相対ペースはおおむね維持でした。順位変化の理由は記録だけでは特定できません。`
- A short card-level note identifies the evidence as valid recorded laps and
  nearby competitors. It must not expose a raw per-lap event feed or create
  a new URL, history, or comparison-control state.
- The section remains inside the existing left-hand summary card beneath the
  chart. Mobile keeps it inside that card above the stacked lap-summary card;
  it must not create page-level horizontal overflow.

### Measurement contract

1. Only the existing valid checkpoint and valid timed-lap rules apply:
   positive unique lap number, finite cumulative time/rank for a checkpoint,
   and positive timed lap with a valid preceding checkpoint for a timed lap.
   Missing, duplicate, invalid, and post-final records are never inferred.
2. The rider's assessed interval ends at their last valid checkpoint. This is
   also true for DNF and annotated-rank cases; the card describes only the
   recorded interval and never assigns a retirement reason or interprets an
   opaque official annotation as a particular event status.
3. Rank facts use the first/last valid checkpoints in that interval. `最高順位`
   is the smallest observed rank (earliest lap wins a tie). `最大の順位変化` is
   the largest absolute change between adjacent observed rank checkpoints;
   it names the direction and the later lap. Missing laps are not treated as
   adjacent observations.
4. The comparison cohort begins with every graphable rider whose strict rank
   relation to the selected rider reverses across two shared valid
   checkpoints. Equal ranks are not a reversal. If fewer than two such riders are available, it is augmented
   with unique graphable riders within five ranks of the selected rider at any
   shared valid checkpoint. A rider contributes pace only on a lap where both
   riders have valid timed laps.
5. For each cohort rider with at least two common valid timed laps, calculate
   `(peer late lap - selected late lap) - (peer early lap - selected early
lap)`. The median of those rider-level changes is the relative-pace trend;
   a positive value favors the selected rider late, a negative value favors
   the peer late. Its neutral tolerance is the larger of three seconds and
   two percent of the selected rider's mean valid lap time. Values outside
   that tolerance use `周囲との相対ペースを上げ` / `周囲との相対ペースを下げ`;
   values within it use `周囲との相対ペースはおおむね維持`. These phrases
   describe the full measured comparison interval, not necessarily the latter
   half of the race. When the pace direction and net-rank direction do not
   align, the narrative separates the facts and states that the reason for the
   rank change cannot be identified from the records alone. It never claims a
   cause or generalizes from a missing measurement.
6. A rider with no rank interval, no valid timed comparison, or fewer than
   two cohort riders with two shared valid timed laps receives the neutral unavailable message `記録が限られるため、レース展開は評価できません。` instead of a fabricated
   conclusion. Short races are eligible whenever their actual records meet
   the same evidence rule; they do not need a minimum race duration or lap
   count.

### Compatibility and non-goals

- Preserve all current race JSON contracts, URL parameters, chart values and
  render semantics, DNF/lapped meanings, result-table behavior, comparison
  controls, and lap-summary metrics.
- Do not add collection, cross-race history, any new dependency, generated
  data, AI model, user-entered narrative, or inference about race incidents.
- Do not reinterpret DNF, opaque annotated-rank labels, missing, duplicated,
  or invalid data.

### Acceptance criteria

1. A graphable normal finisher, DNF rider, annotated-rank rider, and short three-lap race each
   receive a narrative only when valid recorded evidence is sufficient.
2. Narratives numerically state a measurable net rank movement where present
   and correctly distinguish relative pace improvement, maintenance, and
   decline without cause attribution.
3. The cohort prioritizes observed rank-reversal riders and uses the
   five-rank supplement only when fewer than two reversal riders exist.
4. Missing/duplicate/invalid and unmatched timed laps neither affect a fact
   nor cause a gap to be bridged. Insufficient evidence produces the exact
   neutral unavailable message.
5. The existing rank/top-gap/promotion meanings inside `SummaryCard`,
   `LapSummaryCard`, all charts, URL/history, error states, keyboard behavior,
   and 320px/390px layouts remain compatible.

### RACE-STORY-1B correction — competitive time-gap relevance

Status: COMPLETE — independent review and production smoke verification passed

The original whole-race first/last-lap comparison can misattribute a late
sprint by riders who no longer affect the selected rider's position. The
story must instead use a competitive interval ending at the selected rider's
last observed rank movement. A peer contributes only if it has two shared
valid timed laps in that interval and is within one selected-rider mean lap
time in cumulative gap at either of those observations. This preserves the
rank-reversal and five-rank cohort rules but makes cumulative time gap a
required relevance condition.

If the selected rider reaches rank 1 through consecutive valid checkpoints
and remains rank 1 through their last checkpoint, the narrative is factual and
does not evaluate later peer pace: `N周目に首位へ上がり、そのまま首位を守り切りました。`.
If rank 1 is held continuously from the first valid checkpoint through the
last, it reads `首位を守り切りました。`. These statements do not infer a
physical solo gap; they report only recorded rank continuity and do not bridge
a missing or invalid checkpoint.

### RACE-STORY-1C correction — non-causal wording

Status: COMPLETE — independent review and production smoke verification passed

Relative pace and net rank change are separate observations. When their
directions align, the card may express them together. When they do not align,
including a rank movement with maintained pace, the card must list the rank
and pace facts separately and state that the records cannot determine the
reason for the rank change. Pace wording refers to the measured comparison
interval and must not presume that it is the latter half of the race.

### RACE-STORY-1D phase summary

Status: COMPLETE — independent review and production smoke verification passed

For six or more valid selected-rider checkpoints, split the observed records
by count into an equal first and latter group. Display one line per group:
`前半: N位→M位、相対ペース…` and `後半: N位→M位、相対ペース…`. Rank and
pace are parallel facts; neither is phrased as the other's cause. A phase
with insufficient shared timing evidence reports only its observed rank range
and `ペースは評価できません。`. Five or fewer valid checkpoints continue to
use the existing whole-race narrative without a split.

## Current design - UX3-5 Limited Scope Implementation

Status: ACTIVE — UX3-5 re-audit/remediation; external human field test remains blocked
Active Change: UX3-5 MR-01 / MR-02 / MR-03 only

### Goal

Apply only the three UX3-4 `Fix Now` findings with the smallest safe changes:

- MR-01: make comparison lines, names, and roles traceable when many riders
  are shown;
- MR-02: make `周回差` visibly mean single-lap time difference and distinguish
  it from result-table `-1周` without changing any numeric semantics;
- MR-03: keep the direction and sign meaning of every chart metric visible at
  the point of use.

The change must preserve POS-01 through POS-05: readable results, chart-first
value, the meet/category/result path, metric switching, and comparison value.

### Non-goals

- No MR-04 through MR-12 implementation, no deferred-finding redesign, and no
  new Human Field Test claim.
- No change to URL/deep-link, browser history, category selection, rider
  selection, comparison state, metric state, lap state, disclosure state, or
  chart data/semantics.
- No change to `DNF`, lap-down, `-1周`, cumulative gap, or single-lap delta
  calculations and no upstream data-contract change.
- No mobile redesign. Mobile checks are regression checks for the three direct
  changes only.

### Expected behavior

- In crowded comparison mode (`isAllMode` or more than eight displayed riders),
  the chart is followed by a wrapping, accessible series key containing every
  unique `comparisonRiders` entry, including the primary rider, and its role.
  Context lines receive deterministic categorical colors from the displayed
  rider order while retaining a dashed, lower-emphasis style. For a bounded
  crowded non-`all` view of at most twelve displayed riders, tooltips expose
  individual context rider names and values. `all` mode and larger datasets
  retain the existing aggregate context summary to avoid large-tooltip
  overflow; in those cases the key names primary/fixed riders individually and
  gives an explicit count for the aggregated context. The key remains the
  authoritative name-to-line reference for the entries it lists.
- The visible active-tab chart-reading guide states that `周回差` is
  single-lap time difference and is not the result-table `-1周` status. It
  also states that differences are relative to the selected rider and gives
  positive/negative meaning.
- The guide states that a smaller rank number is better and is drawn higher,
  while a lower lap-time value is faster and is drawn lower. It keeps the
  existing step/linear chart rendering. The lap-detail label uses a
  clarifying single-lap-time name for the pace metric.

### Architecture and data flow

`ChartTabs` remains the composition boundary. `lib/chartSeriesStyles.ts`
assigns deterministic styles from the already displayed rider order. A small
series-key view is rendered by `ChartTabs`; `RoleAwareTooltip` receives an
explicit crowded-mode flag to expose context entries. A pure
`lib/chartReadingGuide.ts` owns the four explanatory strings so unit tests can
assert the evidence-backed terminology and direction guarantees. Existing
`dataTransform`, URL serialization, and `RaceViewer` interaction callbacks
remain unchanged.

```text
displayed riders -> series style map -> chart lines / crowded series key / tooltip
active metric -> reading guide -> visible chart explanation + accessible description
```

### Error and edge behavior

- Empty rider lists, missing lap data, unavailable comparison data, loading,
  error, and not-found states keep their existing branches and copy.
- A series key wraps within its card at 390px and 320px-class widths; it must
  not create page-level horizontal overflow. Long rider names may break. The
  active-tab reading guide remains visually available at both widths and may
  wrap; it is not hidden to make room for the chart.
- Color remains supplemental: every key contains text role/name labels and the
  tooltip contains text names. Keyboard focus, target size, and all existing
  disclosure controls remain unchanged.
- The style helper handles duplicate rider IDs using its existing first-entry
  behavior and cycles deterministically if more context riders exist than the
  palette. Palette assignment is intentionally based on the current displayed
  order: it is stable across rerenders and metric tabs, while changing the
  comparison set may reassign context colors.

### Compatibility constraints

Keep `/`, `/race/[meetId]`, upstream types, chart metric formulas, `stepAfter`
rank rendering, `linear` time rendering, and existing test/runtime dependencies.
Only the relevant chart components, pure style/guide helpers, tests, and the
UX3-5 implementation report/design-plan/audit documents may change. Existing
UX3-4 and review evidence files are preserved byte-for-byte.

### Acceptance criteria

1. MR-01: crowded comparison shows every unique displayed rider name and role
   in a wrapping series key, except that `all` mode and datasets above the
   bounded tooltip threshold may use the explicit aggregate context item;
   context line colors are deterministic and distinct until palette cycling;
   bounded non-`all` crowded tooltip entries include rider names while
   large/`all` views retain the aggregate safety behavior.
2. MR-02: visible guide and lap-detail label identify `周回差` as single-lap
   time difference and explicitly distinguish result-table `-1周`; formulas
   and displayed numeric values are unchanged.
3. MR-03: the active-tab visible guide covers rank, cumulative gap, single-lap
   difference, and lap-time direction/sign semantics relative to the selected
   rider where applicable.
4. POS-01–POS-05 are preserved, and no URL, state, disclosure, or error branch
   regresses.
5. Unit tests cover style assignment, aggregate behavior, and the four guide
   strings. Full test, typecheck, lint, build, `git diff --check`, and browser
   checks pass.

### Validation commands

- `npm test`
- `npx tsc --noEmit`
- `npm run lint`
- `npm run build`
- `git diff --check`
- Browser verification at 1440×900, 1280×720, optional 1024×768, 390×844,
  and 320px-class width, including reload and back/forward.

### UX3-5 specification audit resolutions

- `isAllMode || comparisonRiders.length > 8` is the crowded condition. The
  series key lists the unique displayed `comparisonRiders` in their supplied
  order exactly once, using the existing role labels `注目選手`, `固定比較`,
  and `参考選手`. Gap/Pace charts still omit the primary plotted line; the
  key includes it because it is the selected reference.
- Context colors use a separate eight-color categorical palette with at least
  the existing chart palette's intended chart-background contrast. Assignment
  follows displayed order, is deterministic across rerenders and metric tabs,
  and cycles only after the palette is exhausted. It is not a persistent rider
  identity color contract across comparison-mode changes.
- Crowded non-`all` tooltips show all valid context payload entries when there
  are at most twelve displayed riders. `all` mode and larger datasets keep the
  existing aggregate context range; no missing-value inference is added. The
  complete static series key is the authoritative name-to-line mapping.
- The four authoritative guide strings are tab-specific and active-tab
  visible: rank says smaller numeric rank is better and visually higher; gap
  says the selected rider is the zero reference and positive is slower/behind,
  negative is faster/ahead; pace says the same and explicitly distinguishes
  chart single-lap difference from result `-1周`; lap says smaller time is
  faster and visually lower. No signed meaning is invented for rank/lap.
- Browser acceptance checks use the existing production fixture when available
  and require: no document-level horizontal overflow; the crowded key exists,
  contains each displayed name and role once, wraps within the viewport, and
  has no clipped item; all four tabs expose their guide; existing results,
  selection, comparison, metric, lap, disclosure, reload, and back/forward
  flows still work. Tooltip name inspection is manual/pointer-based and is
  bounded to the non-`all` twelve-rider case.
- POS-01 through POS-05 are verified through the existing automated behavior
  tests plus the browser flow: result table unchanged; chart-first structure
  and rank/lap value remain; meet/category/result navigation remains; four
  metric tabs remain operable; comparison count/fixed selection remain
  operable. Step/linear types, `connectNulls={false}`, sparse values, and
  missing-lap behavior remain unchanged.

### UX3-5 re-audit resolutions (2026-09-10)

- The implementation attribution baseline is committed UX3-5 change `eee5570`,
  which follows the UX3-4 evidence baseline `79cf29f`. The current HEAD is
  `475485f`; existing dirty UX3-7R files are user-owned, remain uncommitted,
  and are not included in the UX3-5 change set. Verification may observe the
  current tree, but the report separates those pre-existing changes from
  UX3-5 and does not stage or discard them.
- UX3-5 remains the contract for MR-01–03 even where the dirty UX3-7R tree
  overlaps a component. A direct regression of an MR-01–03 criterion may be
  corrected in the overlapping file only at the smallest possible hunk; other
  UX3-7R layout, results, or disclosure behavior is outside this task.
- The static key is complete for the displayed unique riders in ordinary and
  bounded crowded modes. The existing all-mode/large-data aggregate context
  item is explicitly permitted by the UX3-4 safety boundary; tooltip
  completeness is separate and is individual only for non-`all` crowded views
  with at most twelve raw displayed riders.
- Crowded and tooltip thresholds use raw `comparisonRiders.length`, as the
  existing composition contract does. The key deduplicates rider IDs in input
  order; the style helper keeps its first-entry behavior. No synthetic primary
  entry is created for inconsistent stale state, because URL normalization and
  `useComparisonRiders` already supply the selected rider in the comparison
  list; such inconsistent state is not a new UX3-5 behavior.
- The active-tab guide is the required visible guide. Inactive tab content may
  be unmounted by the existing Tabs primitive, but switching to each tab must
  expose its own guide and accessible description. This is not a requirement to
  keep four guides simultaneously visible in the DOM.
- 320px/390px checks are technical regression checks, not human evidence and
  not a claim that Mobile triangulation is complete. If exact viewport control
  is unavailable, the report must mark that evidence unavailable rather than
  claim a mobile PASS. External Human Field Test remains
  `BLOCKED — PARTICIPANTS UNAVAILABLE`.
- POS-01–POS-05 are accepted through observable checks: result table/name/
  status readability; chart-first rank/lap availability; unchanged route
  navigation; four-tab operation; and preserved comparison count, fixed
  selection, and selected-rider emphasis. Numeric semantics, disclosures,
  URL state, and error branches are regression contracts, not redesign targets.

Status: ACTIVE — UX3-1C specification resolved; implementation in progress
Active Change: UX3-1C Feedback Intake

## Current design - UX3-1C Feedback Intake

Status: IMPLEMENTATION COMPLETE — production provider configuration required

### Goal

Add the UX3-1B-approved feedback intake as a secondary action without changing
Human Field Test status or the completed analysis workspace. The feature is an
anonymous, optional-contact feedback form at `/feedback` with a server-owned
validation and provider boundary.

### Non-goals

- No Human Field Test, micro-feedback, NPS, popup survey, screenshot,
  attachment, account, feedback history, dashboard, analytics, database, or
  unrelated UX/layout/chart redesign.
- No change to the existing URL/history, Results, Lap Detail, rider sheet,
  comparison, metric, chart, scroll, or focus contracts.
- No client-side Basin request, provider SDK, secret, tracking identifier,
  cookie, raw user-agent, full URL, referrer, rider name, screenshot, or
  arbitrary local-storage capture.

### Approved architecture and data flow

```text
layout entry / feedback route
  -> client-only allowlisted URL/context snapshot
  -> POST /api/feedback
  -> server schema validation + honeypot boundary
  -> provider-neutral adapter
  -> Basin Starter form endpoint
```

`lib/feedback/feedbackSchema.ts` owns the canonical categories, context enums,
limits, and server validation. `lib/feedback/context.ts` is a pure,
testable client-safe boundary that reads only known URL keys, normalizes the
browser family, bounds viewport values, and emits the approved
`FeedbackContext`. `lib/feedback/provider.ts` exposes a provider-neutral
`submitFeedback` interface and contains the server-only Basin adapter. The
route handler forwards only validated canonical fields and converts all
provider failures to the public canonical error.

The canonical payload is:

```ts
type FeedbackSubmission = {
  schemaVersion: 1;
  category: FeedbackCategory;
  message: string;
  contactEmail?: string;
  context: FeedbackContext;
};
```

`FeedbackContext` contains only `route`, optional app IDs and known analysis
state (`meetId`, `raceId`, `categoryId`, `riderId`, `fixedRiderIds`, `metric`,
`comparisonMode`, `lap`, `season`, `series`), bounded viewport dimensions,
normalized browser family, and public build version. `riderId` is sent without
the rider name. Unknown query parameters, fragments, raw URL, cookies, raw
UA, referrer, and arbitrary storage are discarded. The entry stores the
allowlisted state in a short-lived `sessionStorage` snapshot solely to retain
race context across navigation to `/feedback`; it is cleared after submit or
route departure and is never used as a user identity.

### UI and navigation

- Desktop (`min-width: 1024px`): a compact fixed `ご意見・不具合を送る`
  entry uses `bottom: calc(1rem + env(safe-area-inset-bottom))` and
  `right: 1rem`, remains visually subordinate to analysis, and has a visible
  keyboard focus ring. Its clearance is verified at 1440×900, 1280×720,
  1024×768, and zoom-equivalent narrow layouts.
- Mobile (`<1024px`): no fixed floating control. The same entry is in a
  non-sticky global footer with safe-area padding, after page content, so it
  does not cover the rider sheet, browser controls, chart, Results, or Lap
  Detail. It remains reachable at 390×844 and 320×568 without page overflow.
- `/feedback` is a direct route with a clear return link. When entered from a
  race, the return target preserves the existing race URL query exactly; a
  direct visit returns to `/`. No overlay or history rewrite is introduced.
- The form has category, message, optional email, hidden honeypot, concise
  privacy disclosure, explicit sending text, inline errors, retry without
  clearing fields, and an announced success state. A successful send clears
  the temporary context snapshot and prevents resubmission; a failed send
  retains category, message, contact, and context.

### Validation, abuse, and environment behavior

The server accepts only `POST` with bounded JSON. It validates schema version,
category enum, non-whitespace message (1–4,000 characters), optional email
(max 254 and basic format), context key allowlist, ID lengths, max four fixed
riders, positive lap bounds, explicit enums, and viewport bounds of 240–10,000.
Unknown payload/context keys are rejected before provider invocation. A filled
honeypot is treated as an internal non-forwarded rejection with a generic
success-shaped response. The client disables submit while sending and never
automatically retries; manual retry is available. Provider/network/timeout /
malformed responses return the same generic retryable error without details.

`FEEDBACK_BASIN_ENDPOINT` is server-only and is configured separately for
Development, Preview, and Production. `NEXT_PUBLIC_APP_VERSION` is optional
public build metadata only; when absent, the package version is used. Missing
provider configuration does not fail build or page rendering; submit returns a
controlled failure. Production release additionally requires Basin Starter,
allowed-domain/basic spam filtering, 90-day form retention, and an operator
procedure for monthly export/deletion checks. Raw exports are temporary and
must be deleted within 90 days; only de-identified issue aggregates may remain.

### Acceptance criteria and validation

All UX3-1C AC1–AC21 in the user brief must pass. Required commands are
`npm.cmd test`, `npx.cmd tsc --noEmit`, `npm.cmd run lint`, `npm.cmd run build`,
and `git diff --check`, plus browser verification at the specified desktop and
mobile sizes, security/privacy/UX review, and production smoke when provider
configuration is available.

### UX3-1C specification audit resolutions

- This UX3-1C section is the active design entry. The older Phase 2 sections
  below remain historical records and are not an implementation gate for this
  task. Human Field Test remains `NOT YET EXECUTED`.
- Basin uses `FEEDBACK_BASIN_ENDPOINT`, a server-only environment variable.
  The adapter sends a `POST` with `application/x-www-form-urlencoded` body
  using the canonical field names `schemaVersion`, `category`, `message`,
  optional `contactEmail`, and `context` as one JSON string. It adds only an
  ephemeral `Idempotency-Key` header. A 2xx response is accepted; a JSON
  response with an explicit false `ok`/`success` flag or invalid JSON when
  JSON content type is declared is malformed. 408/425/429/5xx, timeout, and
  malformed responses are retryable; other 4xx responses are rejected.
- Missing `FEEDBACK_BASIN_ENDPOINT` returns a generic 503 retryable response
  in Development, Preview, and Production. It never fails build or page
  rendering. Preview and Production must use separate configured Basin
  endpoints; no environment silently sends to another environment.
- The canonical user-facing category values remain the slugs and Japanese
  labels fixed in `feedback-provider-decision.md`. No internal triage type or
  severity is inferred or added to the client payload; operators may map it
  later outside this intake contract.
- Validation trims message/email/IDs, rejects empty or control-only messages,
  preserves message text as text (no HTML/Markdown rewriting), and uses
  Unicode code-point counts for limits. Empty optional email is omitted. IDs
  accept only bounded ASCII identifier characters (`A-Z`, `a-z`, `0-9`, `.`,
  `_`, `:`, `-`). The client context builder drops invalid optional URL
  values; the server rejects malformed values. Unknown top-level or context
  keys are rejected with 400 before provider invocation.
- The transport honeypot is a top-level string field named `website`. It is
  visually off-screen, `aria-hidden`, unfocusable, and empty for normal users.
  A nonblank value returns the same generic accepted response without provider
  invocation or internal persistence. A non-string honeypot is invalid.
- No app-level IP/network rate-limit store is added because that would create
  a new tracking/persistence boundary. Abuse baseline is bounded JSON,
  validation, honeypot, client duplicate suppression, and Basin basic spam
  filtering/allowed-domain configuration. Optional deployment WAF/edge limits
  may be enabled separately and are not part of the feedback payload.
- The client creates an ephemeral UUID per form instance and sends it only as
  `Idempotency-Key`; the server/provider do not persist it and no strict
  cross-session dedupe is claimed. The form disables submit while sending and
  never automatically retries.
- Entry navigation stores a `sessionStorage` record under a fixed key with
  only canonical context plus a same-origin relative `returnTo` path carrying
  known URL keys (`season`, `series`, `category`, `rider`, `compare`,
  repeated `fixed`, `tab`, `lap`). Unknown query, fragment, raw UA, cookies,
  and arbitrary storage are not stored or forwarded. The feedback return
  control uses browser back when the snapshot came from the entry, preserving
  the race URL and browser history scroll; direct visits return to `/`.
  Snapshot data is cleared on successful submit or feedback-route departure.
- Validation errors focus the first invalid field in category → message →
  email order and associate each message with `aria-describedby`. Server/
  provider errors focus a route-local alert summary without moving focus to
  the application analysis workspace. Success replaces the form with a
  focusable live status and a return control; the form cannot resubmit.
- The global layout owns one compact desktop fixed entry and one mobile
  non-sticky footer row. The fixed control is visually subordinate and the
  wrapper provides bottom clearance; `/feedback` hides the entry so the form
  remains primary. Browser smoke is manual/agent-browser evidence with
  screenshots and console/DOM checks; no browser test dependency is added.
- Retention is operationally strict: Basin form retention is configured to
  90 days, exported raw copies are private temporary files deleted within 90
  days, and raw data is never kept longer for P0/P1. Only a de-identified
  issue key, minimal reproduction condition, category, severity, occurrence
  count, and decision note may remain until resolution +30 days and at most
  12 months. Production setup must record the Basin setting and monthly
  deletion review before release. Provider configuration remains a separate
  production gate from code completion.

## Closed design - Phase 2 Slice 8: data provenance and freshness metadata

### Goal

Make the origin and freshness of a displayed race result immediately
understandable without claiming that collector data is an official organizer
result. Use only the existing `RaceResult.updatedAt` and the stable public
collector repository path already implied by `DATA_BASE_URL`.

### Non-goals

- No upstream collector contract, `RaceResult` type, or data-fetch endpoint
  change.
- No invented official-result URL, officialness flag, event period, or result
  status. The viewer must not infer those values from race names or IDs.
- No new dependency, authentication, persistence, route, or deployment
  configuration.

### Product behavior

- `RaceHeader` shows a compact full-width metadata row below the existing
  title/category/count row: the collector data update time in JST, a link
  labeled `取得元データ (GitHub)`, and visible text stating that the display
  is not an official result.
- The timestamp is formatted from `race.updatedAt` using the fixed format
  `YYYY/MM/DD HH:mm JST` (zero-padded, no seconds) and an explicit Asia/Tokyo
  timezone. A string is accepted when the JavaScript date parser can produce
  a finite date; empty, whitespace-only, malformed, or otherwise unparseable
  values render `更新日時不明` and never throw.
- The source link targets the public collector file
  `https://github.com/tai1729/cyclocross-data-collector/blob/main/data/race-{raceId}.json`.
  The link is an external reference to collected source data, not an official
  organizer result link.
- The source link uses the same tab and the existing visible focus treatment;
  it is not opened in a new context. The metadata is explanatory text and a
  link, not color-only status. It wraps within the existing sticky header at
  320px/390px, keeps keyboard focus visible, and does not change the result
  table or analysis state.

### Architecture and data flow

`lib/raceMetadata.ts` owns the pure timestamp formatter and source URL builder.
It accepts untrusted runtime values, returns a safe display string or nullable
URL, and has no fetch or React dependency. `RaceHeader` calls these helpers for
the already validated `RaceResult`; `RaceViewer` and the data-source boundary
stay unchanged.

```text
RaceResult.updatedAt + raceId
  -> pure metadata helpers
  -> RaceHeader metadata row
  -> user can identify freshness and inspect collected source data
```

### Error and compatibility behavior

- The existing race name, category, rider count, finish/DNF count, sticky
  header, loading/error/not-found branches, and all chart semantics remain
  unchanged.
- Date parsing is total. The helper trims the input before parsing and uses the
  explicit Asia/Tokyo conversion; dates outside the supported parse range or
  malformed strings use the explicit unknown-time copy rather than a
  browser-local time. The upstream `RaceResult.updatedAt` type remains
  `string`; collector data is expected to use UTC ISO 8601, while offset-based
  and other parser-compatible values are handled safely.
- `raceId` is trimmed, then encoded as one URL path segment. Empty or
  whitespace-only IDs produce no source link; they do not create a malformed
  or guessed URL.
- Metadata is rendered only in the existing successful-race `RaceHeader`.
  Loading, network/http/invalid-data, not-found, and analysis-unavailable
  surfaces keep their existing behavior.
- The UI does not call the source link official and does not expose secrets or
  raw untrusted values as HTML.

### Acceptance criteria

1. A valid `updatedAt` is shown as `YYYY/MM/DD HH:mm JST`, converted from the
   input instant to Asia/Tokyo.
2. Invalid/empty `updatedAt` shows an explicit unknown state without throwing.
3. A valid race ID produces the exact collector GitHub source link with proper
   path-segment encoding; empty IDs do not produce a link.
4. The header visibly distinguishes collected data from an official result.
5. Existing race/result/analysis/error/not-found behavior is unchanged.
6. Metadata wraps and remains keyboard-usable at desktop and 320px/390px
   widths without page-level horizontal overflow. The existing title and
   category/count summary remain the first row, and the metadata occupies the
   next full-width row inside the sticky header.
7. Pure helper tests cover UTC, offset conversion, empty/whitespace,
   malformed/non-date values, and path-segment encoding. Browser smoke covers
   the normal metadata row, source-link target/focus, not-found preservation,
   and narrow-width wrapping; existing automated tests cover the other error
   branches.
8. Full required validation and independent review pass.

### Validation commands

- `npm.cmd test`
- `npx.cmd tsc --noEmit`
- `npm.cmd run lint`
- `npm.cmd run build`
- `git diff --check`
- Browser smoke for valid/invalid metadata, source-link target, not-found, and
  desktop/320px/390px header wrapping.

### Slice 8 specification audit resolutions

- `updatedAt` is treated as the collector-data update timestamp. The UI uses
  `データ更新` wording and never calls it the official result publication time.
  The exact display is zero-padded `YYYY/MM/DD HH:mm JST`, using `ja-JP`
  numeric parts and `Asia/Tokyo`; seconds and weekday are omitted.
- The helper trims a runtime value and accepts it when `new Date(value)` yields
  a finite instant. This accommodates the collector's UTC ISO 8601 sample and
  offset-based values without silently requiring a stricter upstream contract;
  empty, whitespace-only, malformed, non-date, or out-of-range values use
  `更新日時不明`.
- Because the upstream data has no official result URL or officialness field,
  the only link is the public collector GitHub file and the non-official note
  is always visible with the metadata row.
- Formatting uses `ja-JP` numeric parts with `Asia/Tokyo` and a fixed `JST`
  suffix; malformed values use `更新日時不明`. This avoids user-machine
  timezone drift while keeping the helper deterministic.
- The source URL accepts only a nonblank race ID after trimming and encodes it
  as one path segment. The visible link label is `取得元データ (GitHub)` and it
  uses same-tab navigation with no new-tab `target`; no raw query or arbitrary
  URL is accepted from the data.
- The existing `RaceHeader` first row keeps its two-column title and summary
  layout. The metadata is a full-width second row inside the sticky header and
  may wrap at narrow widths without horizontal overflow. It is rendered only
  after a successful race response, including when the successful race has an
  analysis-unavailable rider.
- The metadata row is owned by `RaceHeader`; no changes are made to fetching,
  route boundaries, table semantics, chart state, or upstream types. Unit
  tests provide invalid-input coverage; browser smoke verifies valid display,
  link href/focus, sticky visibility, not-found preservation, and 320px/390px
  wrapping.

## Current design - Phase 2 Slice 7: URL-synchronized filters and analysis state

### Goal

Make the list filters and race analysis state addressable by URL so browser
back/forward, reload, revisit, and sharing restore the same observable view.
The feature preserves the existing routes, data contracts, comparison limits,
sparse chart semantics, and error/not-found behavior.

### Non-goals

- No path or route migration, upstream collector contract change, export,
  persistence service, authentication, or new production dependency.
- No URL synchronization for transient hover state, rider-picker search text,
  focus, scroll position, or tooltip visibility.
- No change to ranking, lap validity, comparison reconciliation, chart
  formulas, data-fetch endpoints, or loading/error/not-found surfaces.

### URL contract

The URL uses readable query parameters and `URLSearchParams` encoding. Values
are omitted when they represent the default state.

Home (`/`):

- `season=<season>` selects a known season; omission means all seasons.
- `series=<series>` selects a known series within the selected season;
  omission means all series. A series without a matching selected season is
  invalid and falls back to all series.

Race (`/race/<meetId>`):

- `category=<raceId>` selects a category; omission means the first category in
  upstream `order` order.
- `rider=<riderId>` selects an existing rider in the loaded race; omission
  means no primary rider. A real rider with data-quality or no-checkpoint
  problems is retained so the existing unavailable analysis state remains
  visible.
- `compare=0|1|2|3|4|5|pinned|all` selects the existing comparison mode;
  omission means `2` (`+-2`). `all` is accepted only when the existing
  graphable-rider limit allows it; otherwise it falls back to `2`.
- `fixed=<riderId>` may occur repeatedly for pinned mode. IDs are deduplicated
  in first-seen order, limited to the existing four fixed-rider maximum, and
  filtered to graphable riders other than the primary. Fixed IDs are omitted
  from the canonical URL when the mode is not `pinned`.
- `tab=rank|gap|pace|lap` selects the chart tab; omission means `rank`.
- `lap=<positive integer>` pins a lap detail selection only when that number is
  present on the current race lap axis. Omission means the unpinned first-lap
  fallback. A lap is never inferred from a hover event.

Race links retain the current Home `season` and `series` values as optional
return-context query parameters with the same names. `RaceViewer` ignores
them for race state and uses them only for its back-to-list links. Direct race
visits without that context return to `/`. Home validates the context after
navigation.

Unknown query parameters are preserved when a known parameter is changed, so
future links are not destroyed. Known invalid or redundant values are removed
by canonicalization after the relevant data is available.

### State ownership and data flow

`lib/urlState.ts` is the pure parser, normalizer, serializer, and query-update
boundary. It owns allowlists, defaults, fixed-ID limits, positive-integer lap
parsing, and deterministic omission of default values. It does not fetch data
or render UI.

```text
URL query
  -> parse raw state
  -> normalize against meets/categories/riders/lap axis
  -> local UI state in MeetSelector/RaceViewer
  -> explicit interaction pushes a canonical query
  -> browser navigation reparses the query and restores the same state
```

`MeetSelector` initializes and reconciles season/series from the URL and
updates the URL for filter changes. Changing season clears series in both the
UI and query. Meet links carry the current list context.

`RaceViewer` owns durable race state and passes controlled tab/lap state and
callbacks into `ChartTabs`. Category selection is applied before the race
fetch; a category change clears rider, fixed IDs, tab, and lap and restores
comparison mode `2`, matching existing behavior. Rider/mode/fixed changes are
validated against the loaded race and existing comparison-hook rules before
being rendered or serialized. `ChartTabs` renders charts and forwards
hover/select/detail controls; it never writes the URL directly.

The URL is the external source of truth. An explicit user action uses
`router.push`, including deliberate lap selection/navigation, so back/forward
can restore meaningful states. Initial state and invalid-value canonicalization
use `router.replace`. Hover changes the visible detail lap only while
unpinned and never creates history entries or query churn.

### Normalization and compatibility behavior

- Parsing is total: malformed, unknown, duplicate, over-limit, or stale values
  never throw and always resolve to safe existing defaults.
- Category, rider, fixed ID, and lap validation happens after their respective
  data is loaded. Until then, the existing loading state remains authoritative.
- An invalid category uses the first ordered category and removes the invalid
  category value. An invalid rider is cleared. Invalid comparison modes, fixed
  IDs, tab values, and lap values are canonicalized using the defaults above.
- A category change resets analysis selection exactly as the current UI does.
  A primary rider change removes that rider from fixed IDs. Removing the last
  fixed rider keeps `compare=pinned` but renders the existing no-comparison
  state.
- Existing `useComparisonRiders` remains the final reconciliation boundary;
  URL normalization does not weaken graphability, all-mode, or fixed-rider
  limits.
- Existing data-load errors, invalid race data, empty categories, and
  not-found routes remain unchanged. URL state never masks an error or creates
  a second fetch contract.

### Responsive and accessibility behavior

The query controls use the existing Base UI controls and focus styles. No
URL-only state is required to understand the current view: season, series,
category, rider, comparison mode, active tab, and pinned lap remain visible in
their existing controls/panels. Existing 44px mobile targets, wrapping, and
320px/390px no-horizontal-overflow requirements remain acceptance criteria.

### Affected components and files

- New pure URL contract and tests: `lib/urlState.ts`,
  `tests/urlState.test.ts`.
- Home state and contextual links: `app/page.tsx`,
  `components/MeetSelector.tsx`.
- Race state and back links: `components/RaceViewer.tsx`.
- Controlled durable chart state: `components/ChartTabs.tsx`.
- Canonical product documents and closeout history: `docs/PRODUCT.md`,
  `docs/DESIGN.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/SPEC_AUDIT.md`, and a
  new dated history document.

### Acceptance criteria

1. Home season/series changes update the URL, clear series when season
   changes, and survive reload, revisit, and browser back/forward.
2. Meet links retain list context and the race list link restores that context
   without changing direct-visit behavior.
3. Race category, primary rider, comparison mode, repeated pinned IDs, active
   chart tab, and deliberate pinned lap are shareable and restored on reload.
4. Invalid, stale, duplicated, or over-limit query values fall back safely and
   are canonicalized without throwing or bypassing existing limits.
5. Browser back/forward restores meaningful in-page URL states, while hover
   does not create URL churn.
6. Existing normal, DNF, lapped, small, large, not-found, loading, error,
   sparse-data, keyboard-focus, and 320px/390px responsive behavior remains
   intact.
7. Pure URL parser/normalizer/serializer tests and the full required test,
   typecheck, lint, build, diff, browser smoke, and independent review checks
   pass.

### Validation commands

- `npm.cmd test`
- `npx.cmd tsc --noEmit`
- `npm.cmd run lint`
- `npm.cmd run build`
- `git diff --check`
- Browser smoke for URL changes, reload/share, back/forward, invalid values,
  normal/DNF/lapped/small/large/not-found routes, and 320px/390px widths.

### Slice 7 specification audit resolutions

The two independent auditors reviewed the canonical documents and current
source. The following decisions close the implementation-significant
questions they raised.

#### Hydration and validation timing

- Both client components read the current query synchronously with Next's
  `useSearchParams`; server pages keep their existing route/data boundaries.
  This avoids a hard-coded first render for a shared URL.
- Because `useSearchParams` can trigger a static-route client-render bailout,
  `app/page.tsx` and `app/race/[meetId]/page.tsx` wrap the query-reading client
  subtree in an explicit `Suspense` boundary with the existing loading-style
  fallback. The race page remains a server component and keeps its existing
  `notFound()` check.
- The meet server payload is sufficient to resolve the category before the
  first race fetch. An unknown category therefore selects the first ordered
  category and only that endpoint is fetched. The invalid category is removed
  with a `replace` after mount.
- Home applies raw season/series only after `meets.json` succeeds. It never
  rewrites the URL during loading or a meet-data error. Race-dependent fields
  are never canonicalized while the selected race is loading or in error.
- After a successful race response, rider/fixed/mode/tab/lap are normalized
  against that response and the current lap axis, then invalid known values
  are removed with one `replace` operation.
- During a category transition, old race-dependent analysis is hidden by the
  existing loading branch. The new URL is the target state: category resolves
  first, dependent state is reset while loading, and the loaded target race
  then hydrates only the target URL's valid dependent values. This applies to
  both browser navigation and direct URL changes; it prevents stale data flash
  without defeating back/forward restoration.

#### Exact transition table

Every explicit transition creates one `push` entry and preserves unrelated
known state, unknown query parameters, and valid return context unless the
table says otherwise:

| Action                              | Writes           | Clears/resets                                                 |
| ----------------------------------- | ---------------- | ------------------------------------------------------------- |
| Home season                         | `season`         | `series`                                                      |
| Home series                         | `series`         | nothing else                                                  |
| Race category                       | `category`       | `rider`, `fixed`, `tab`, `lap`; `compare` becomes default `2` |
| Race primary rider                  | `rider`          | the selected rider is removed from `fixed` in the same entry  |
| Comparison mode                     | `compare`        | `fixed` is removed when mode is not `pinned`                  |
| Fixed add/remove                    | repeated `fixed` | only the changed fixed ID                                     |
| Chart tab                           | `tab`            | nothing; a valid pinned `lap` is preserved                    |
| Deliberate lap select/previous/next | `lap`            | nothing; clear removes `lap`                                  |

The `pinned` mode with zero valid fixed IDs remains `compare=pinned` and keeps
the existing no-comparison UI. Automatic fixed-ID removal caused by primary
selection is part of that one primary-rider `push`, not a second entry. The UI
cannot push an invalid `all` transition; a stale URL `all` normalizes to the
omitted default comparison `2` when the graphable count exceeds the existing
limit. Duplicate fixed values are redundant rather than fatal: the first-seen
valid occurrence is retained, and only one canonical occurrence is emitted.

Known query keys are emitted in this order: `season`, `series`, `category`,
`rider`, `compare`, repeated `fixed`, `tab`, `lap`. Unknown key/value pairs are
copied in their original relative order after the known keys for every push or
replace. The pure serializer preserves repeated unknown pairs as well.

#### Rider, fixed, and lap eligibility

- `rider` is valid when its ID exists in the loaded race, regardless of
  `dataQuality` or checkpoint availability. This preserves the existing
  unavailable analysis surface. Fixed IDs are a separate allowlist: they must
  be graphable, non-primary, unique, and within the four fixed-rider maximum.
- `lap` is normalized solely against the loaded race's `getRaceLapNumbers`
  axis, even when no primary is selected or the selected rider is unavailable.
  A valid value is both the active and pinned lap. An invalid value is removed
  and becomes an unpinned first-axis lap; an empty axis removes `lap` and makes
  both active and pinned state `null`. No lap is restored from hover.
- A valid pinned lap can remain in the URL when analysis is unavailable; the
  existing unavailable state is rendered and no chart hydration is attempted.

#### Return context and malformed values

The back-to-list link uses only the first `season` and `series` values when
each present value matches the current meet (`season` may be absent, allowing
a global series filter). If either present value is stale or mismatched, it
links to `/`. It never carries race analysis keys or unknown keys. Home
performs its normal successful-data canonicalization after navigation.
`URLSearchParams` parsing is wrapped by total helpers: malformed/undecodable
query values are treated as absent and removed; malformed or nonexistent path
IDs continue to use the existing server not-found behavior.

#### Controlled chart boundary

`RaceViewer` owns `activeTab`, `activeLapNumber`, and `pinnedLapNumber` for the
URL-controlled view. `ChartTabs` receives them as controlled props plus
callbacks, while retaining its current chart hover/select/detail semantics.
Tab changes preserve a valid pinned lap. Hover updates an unpinned active lap
locally but does not invoke the URL writer. All controlled-state callbacks
accept only values on the current race axis, and race replacement resets the
state before the new race hydrates.

The pure URL API has separate raw parsing and data-aware normalization inputs:
raw parsing never requires loaded data and never throws; normalization accepts
immutable meet/category/rider/lap snapshots and returns a fully canonical
state only when the required snapshot is available. This keeps fetch/UI state
out of `lib/urlState.ts` and makes defaults, malformed values, and stale-data
behavior directly testable.

## Current active design — Phase 2 Slice 5

### Goal

Make the exact value at a selected lap available below the active chart so
mobile users do not have to rely on a transient pointer tooltip. The same
detail must be reachable by chart hover, chart tap, and keyboard controls at
320px/390px widths.

### Non-goals

- No URL state synchronization, export, official-result metadata, upstream
  contract change, chart-library replacement, or new production dependency.
- No interpolation, gap filling, synthetic primary data, or change to the
  existing chart formulas, line types, role styling, or error routes.
- No change to comparison selection, pinned limits, all-mode eligibility, or
  the existing desktop tooltip behavior.

### Product behavior

- `ChartTabs` owns the active lap detail state for all four tabs. The initial
  detail lap is the first race lap; switching tabs preserves the lap number
  when it is on the race axis and otherwise selects the first race lap.
- Hover updates the detail lap while the selection is not pinned. Clicking or
  tapping the chart pins that lap. Keyboard selection in the detail panel also
  pins it. A visible clear action releases the pin and returns to the current
  first race lap.
- A stable detail panel is rendered immediately below the active chart. It
  contains a native lap selector, previous/next lap controls, the selected lap
  label, and the exact measured values for the riders represented in the chart.
  Controls have visible focus and a minimum 44px target.
- The panel uses the existing semantic roles: rank uses valid checkpoints,
  lap uses valid timed laps, cumulative gap uses the existing checkpoint
  difference, and pace uses the existing timed-lap difference. Missing values
  are displayed as `未計測`; no value is estimated.
- Difference panels include the primary rider as the visible `±0` reference
  when its metric is valid and show comparison ranks only beside an emitted
  value. Rank and lap panels show the corresponding exact primary and
  comparison values. Role labels and text remain available even when color is
  unavailable.
- The existing Recharts tooltip remains for pointer inspection. The panel is
  the persistent/readable alternative and uses `min-h-[13rem]` plus a bounded
  internal value list so changing laps does not change its outer height for a
  given tab/mode. Crowded/all mode scrolls only that value list vertically and
  never introduces page-level horizontal overflow.

### Architecture and data flow

```text
race + primary + displayed riders
  -> active lap state in ChartTabs
  -> existing valid checkpoint/timed-lap maps
  -> pure chart-detail transform
  -> persistent ChartDetailPanel below the active chart
```

The four chart components receive the active lap and two callbacks: chart-level
hover/click events resolve only the Recharts active axis index/payload to a
lap in `raceLapNumbers`; events without a valid axis lap are ignored. Hover
updates the active lap only while unpinned, and chart click/tap pins the
currently resolved axis lap even if all rider values are missing. A vertical
active-lap marker is visual reinforcement only; the DOM detail panel and
controls are the accessible source of the value. The pure transform reuses
`getValidCheckpoints`/`getValidTimedLaps` and existing gap/pace signs.

The panel always renders the primary entry first. On gap/pace its value is a
display-only `±0` only when the primary metric is valid; otherwise it is
`未計測` and is never synthesized into the Recharts payload. Rank/lap show the
active chart's displayed riders in reconciled order; gap/pace show the primary
entry followed by the existing comparison series riders. Native select and
previous/next buttons are the complete keyboard path, with visible labels,
disabled edge states, and focus-visible styling; SVG points do not become
independent focus targets.

### Error and edge behavior

- The first race lap is exactly `raceLapNumbers[0]`. With no race lap axis,
  there is no selected lap; the panel shows an explicit unavailable state and
  disables lap navigation.
- With no comparison rider, gap and pace retain the existing empty chart
  state. The shared panel still exposes lap navigation when an axis exists,
  but its value area says `比較対象なし` and does not imply a zero comparison.
- DNF, lapped, duplicate, invalid, and post-end records follow the existing
  validity rules. A missing value is rendered as `未計測`; the existing status
  card remains authoritative for DNF/lapped interpretation and the panel does
  not invent a second status model.
- Long rider names and labels wrap within the panel. The panel remains
  readable at 320px and 390px and does not depend on hover or color alone.

### Affected components and acceptance criteria

- `lib/dataTransform.ts` and `tests/dataTransform.test.ts`: pure detail
  extraction with rank/metric validity and sparse semantics.
- `components/ChartTabs.tsx` and new `components/ChartDetailPanel.tsx`:
  shared active/pinned lap state, keyboard/touch controls, and stable panel.
- `components/RankBumpChart.tsx`, `GapChart.tsx`, `PaceChart.tsx`, and
  `LapTimeChart.tsx`: hover/click callbacks and active-lap marker only.
- `docs/PRODUCT.md`, `docs/IMPLEMENTATION_PLAN.md`, and
  `docs/SPEC_AUDIT.md`: current contract and closeout.

Acceptance requires: persistent exact detail for all four tabs; hover, tap,
and keyboard reach the same lap detail; missing values remain explicit;
keyboard focus and 44px controls are visible; 320px/390px layouts have no
page-level horizontal overflow; existing chart semantics and routes regress
not; tests, typecheck, lint, build, diff hygiene, browser smoke, and
independent review pass.

## Context and assumption

Phase 2 Slice 1 fixed comparison, Slice 2 role-based chart styling, and Slice
3 time-difference semantics are released on `main`. This change adds the
numeric lap-detail surface that Slice 3 intentionally deferred. The existing
chart, comparison, data-quality, and upstream JSON contracts remain the
baseline.

## Goal

Give the selected rider a precise numeric lap surface so the user can answer
which lap was fastest, what the typical measured lap time was, and where time
was lost to a selected comparison rider without estimating values from a chart.
The existing charts remain available and keep their Slice 3 semantics.

## Non-goals

- No URL state synchronization, official-result metadata, export, or new
  production dependency.
- No change to comparison selection, pinned limits, all-mode eligibility,
  route/error states, or the upstream JSON contract.
- No interpolation across missing laps, synthetic primary data, new ranking
  rules, or new source-data fields.

## Slice 4 product behavior

### Measured lap rows

- The table is built from the selected rider's `getValidTimedLaps` output.
  Each row represents one measured `lapNumber` and includes lap time,
  cumulative time, and `rankAtLap`.
- Rows are not created for missing, duplicated, non-finite, non-positive, or
  post-DNF lap times. The table is explicitly labeled as measured laps so a
  user is not led to believe that missing laps were reconstructed.
- For a DNF rider, the boundary is the greatest `lapNumber` in
  `getValidCheckpoints`; records that do not pass the existing checkpoint
  validation are outside the boundary and are ignored. There is no separate
  source field for a later DNF event, so Slice 4 does not invent one.
- The selected rider's status card remains authoritative for finished,
  lapped, DNF, and unavailable states. A DNF or lapped rider may still show
  the valid rows recorded before the status boundary.

### Compact statistics

- **Fastest lap** is the minimum valid timed lap. If tied, the earliest
  `lapNumber` is shown.
- **Average lap** is the arithmetic mean of all valid timed laps in the table;
  it is rounded only for display.
- In pinned mode, **maximum loss** is calculated per fixed rider at matching
  valid timed laps as `primary.lapTimeSec - fixed.lapTimeSec`. Only positive
  losses are eligible. The display identifies the fixed rider, lap, and
  elapsed loss. If no positive matching loss exists, the item is omitted.
  Ties prefer the earliest `lapNumber`; if tied on the same lap, prefer the
  fixed-rider order supplied to the table.
- Numeric rank presets and all mode show the selected rider's fastest/average
  values but do not add a wide per-rider comparison column. Comparison detail
  for those modes remains in the existing charts and tooltip.
- If the selected rider has valid checkpoints but no valid timed laps, the
  existing result/status card and charts remain available, while the new
  summary omits fastest/average values and the table shows an explicit
  "no valid measured laps" empty state.

### Comparison columns and signs

- Pinned mode adds one per-lap difference column per fixed rider, using the
  existing per-lap formula `fixed.lapTimeSec - primary.lapTimeSec`.
- A positive value means the fixed rider was slower on that lap; a negative
  value means the fixed rider was faster. A value is shown only when both
  riders have a valid timed record for that `lapNumber`.
- Columns are created for every currently reconciled fixed rider in the
  rendered comparison order, even when all cells are blank. Missing
  comparison values are left blank and never treated as zero. A short
  no-matching-laps note may accompany an entirely blank column.
- The maximum-loss summary uses the inverse perspective so positive loss means
  the selected primary actually lost time. Ties prefer the earliest
  `lapNumber`; if tied on the same lap, prefer the fixed-rider order supplied
  to the table.

### Numeric display contract

- Calculations and tie-breaking use the original finite seconds. Lap time,
  cumulative time, and average display use the existing `formatSecToClock`
  (`m:ss`, rounded to whole seconds only at render time).
- Per-lap deltas and maximum loss use the existing `formatGapSec` signed
  display (`+m:ss`, `-m:ss`, or `±ss`), also rounded only at render time.
  A displayed zero does not change candidate eligibility or the underlying
  raw calculation.

### Responsive and accessible presentation

- Desktop uses one accessible `role="table"` representation with lap,
  primary metrics, and optional fixed comparison columns. CSS changes the
  same rows into labeled compact grid rows at narrow widths: lap/time first,
  cumulative/rank second, and comparison deltas below. It is not duplicated
  into separate desktop/mobile content.
- No page-level horizontal overflow is introduced. Long rider names and
  comparison labels wrap. Numeric values use tabular figures and signs are
  accompanied by text labels, not color alone.
- The table and statistics are ordinary readable DOM content and do not rely
  on pointer-only chart tooltips. Existing focus-visible treatment and 44px
  major controls remain unchanged.

### Placement and integration

- `LapSummaryCard` appears in the left analysis column immediately after the
  existing `SummaryCard` and before comparison controls.
- `LapDetailTable` appears in the right analysis column above `ChartTabs`.
  On mobile the source order is controls/status, lap summary, comparison
  controls, lap table, then charts.
- The integration passes the currently reconciled selected rider and fixed
  rider objects. Stale or non-graphable pinned IDs are ignored by the
  existing comparison reconciliation and do not invalidate the primary
  table.

## Product behavior

### Chart vocabulary

- The existing `gap` tab is labeled **タイム差** and describes cumulative time
  difference at the end of each measured lap.
- The existing `pace` tab is labeled **周回差** and describes the difference
  in that lap's measured lap time. The implementation may retain internal
  identifiers for compatibility, but user-facing copy must use these meanings.
- Every difference chart states the reference and sign in visible supporting
  text: the selected rider is `±0`; positive means the comparison rider is
  behind/slower for the displayed metric, and negative means ahead/faster.

### Cumulative time difference

For a comparison rider and the selected primary rider at the same valid
`lapNumber`:

`comparison.cumulativeTimeSec - primary.cumulativeTimeSec`

The series uses valid checkpoints over the union of race lap numbers. A point
with only `lapNumber` is retained when the primary or comparison record is
missing; only the affected rider value is omitted. If the primary record is
missing, no comparison difference can be emitted for that lap. A zero
`ReferenceLine` remains the primary baseline. Positive values mean the
comparison rider has spent more cumulative time; negative values mean less.

### Per-lap difference

For the same `lapNumber`:

`comparison.lapTimeSec - primary.lapTimeSec`

Both records must pass the existing valid-timed-lap rule, including the
requirement for a valid preceding checkpoint except for lap 1. The union lap
axis is retained, but a rider value is emitted only when both the primary and
that rider have a valid timed record at that lap. Positive values mean the
comparison rider was slower on that lap; negative values mean faster. No value
is inferred when either lap is absent or invalid.

### Detail and tooltip

- Difference tooltips show the current metric value for each comparison rider
  represented in the chart payload and that rider's measured `rankAtLap` at the
  same lap. The primary is not synthesized into the difference payload or
  tooltip; its `±0` reference remains the visible baseline, while the rank
  chart remains the source for the primary's rank at that lap.
- Cumulative-gap rank maps use valid checkpoints. Per-lap-difference rank maps
  use valid timed laps. A rank is shown only alongside an emitted metric value,
  never as a rank-only or unavailable row.
- Context riders remain summarized at the hovered lap using the current
  role-aware count plus finite metric min/max; context ranks are not invented
  or aggregated across laps.
- Missing values are omitted. The selected primary remains represented by the
  zero reference line and is not synthesized into a difference payload.
- Rank chart behavior and lap chart values remain unchanged except for the
  shared, readable lap label and role treatment already delivered in Slice 2.

## Architecture and data flow

The existing pure transform boundary remains the source of numerical meaning.
The gap and pace builders receive the same race, primary ID, and displayed
comparison IDs, join by `lapNumber`, and return sparse chart points. The chart
components provide the shared tooltip with read-only maps of valid lap records
so it can show `rankAtLap` without recomputing or inventing data. The
cumulative chart uses checkpoint maps and the per-lap chart uses timed-lap
maps; the primary is not added to either difference payload.

```text
race + primary + displayed riders
  -> valid checkpoint/timed-lap maps keyed by lapNumber
  -> cumulative time-difference / per-lap-difference series
  -> GapChart / PaceChart with explicit sign copy
  -> role-aware metric + same-lap rank tooltip
```

The implementation may introduce semantic helper names such as
`buildCumulativeGapSeries` and `buildLapDeltaSeries`, but must preserve any
existing internal test/API compatibility needed by current consumers. No
external collector contract changes.

## Error and edge behavior

- A primary-only pinned selection keeps the existing no-comparison state for
  both difference charts.
- A primary with no valid checkpoints continues to use the existing analysis
  unavailable state.
- DNF riders use only measured same-lap points before their last checkpoint;
  their internal `finalPosition` is never presented as an official rank.
- Finished riders with fewer laps remain distinguishable as lapped; the
  difference charts do not turn missing later laps into a time gap.
- A missing primary checkpoint creates a sparse point, not a connected line or
  an inferred zero.
- Tooltip labels, long rider names, and sign explanations must wrap within the
  existing viewport-safe card at 320px/390px widths.

## Affected files

- `lib/dataTransform.ts`
- `tests/dataTransform.test.ts`
- `components/ChartTabs.tsx`
- `components/GapChart.tsx`
- `components/PaceChart.tsx`
- `components/RoleAwareTooltip.tsx`
- `components/LapDetailTable.tsx`
- `components/LapSummaryCard.tsx`
- `components/RaceViewer.tsx`
- `docs/PRODUCT.md`
- `docs/IMPLEMENTATION_PLAN.md`
- `docs/SPEC_AUDIT.md`

## Slice 3 baseline acceptance criteria

1. The two difference tabs have distinct Japanese labels and visible sign
   explanations tied to the selected rider.
2. Cumulative difference and per-lap difference use the exact same-lap,
   sparse-valid-data semantics above; existing `linear` lines and
   `connectNulls={false}` remain unchanged.
3. Difference tooltips show current metric values and same-lap ranks for
   comparison riders with emitted values, while the primary remains the zero
   reference and context remains a finite current-point summary.
4. Primary zero baselines remain visible and are not duplicated as synthetic
   chart payloads.
5. Numeric, pinned, all, DNF, lapped, missing-data, loading, error, and
   not-found behavior remains unchanged.
6. The explanations and tooltip remain usable at 320px/390px with visible
   focus and no page-level horizontal overflow.
7. Tests, typecheck, lint, production build, diff hygiene, browser smoke, and
   independent review pass.

## Validation commands

- `npm.cmd test`
- `npx.cmd tsc --noEmit`
- `npm.cmd run lint`
- `npm.cmd run build`
- `git diff --check`
- local browser smoke for numeric, pinned, all, DNF/lapped, and narrow layouts

## Baseline

Phase 1 production acceptance is recorded in
`docs/history/2026-09-05-phase-1-production-acceptance.md`. Phase 2 Slice 2 is
released on remote `main` before this change.

## Slice 4 acceptance criteria

1. A selected rider with valid timed laps receives a measured lap table with
   lap number, lap time, cumulative time, and same-lap rank.
2. Fastest lap and arithmetic average are derived only from valid timed laps;
   fastest-lap ties use the earliest lap and display rounding does not affect
   selection.
3. Pinned fixed riders receive sparse same-lap per-lap deltas with the Slice 3
   sign convention, and the maximum-loss summary identifies the fixed rider
   and lap using the inverse loss formula.
4. Missing, duplicate, invalid, DNF-tail, and unavailable data are omitted or
   represented by the existing status/error surfaces; no values are inferred.
5. Numeric/all modes avoid wide comparison columns while retaining selected
   rider statistics and existing chart behavior.
6. A selected rider with checkpoints but no valid timed laps receives an
   explicit empty lap-detail state and no misleading fastest/average values.
7. Desktop and 320px/390px layouts expose the same numeric information without
   page-level horizontal overflow; labels, signs, focus, and status are not
   conveyed by color alone.
8. Tests, typecheck, lint, production build, diff hygiene, browser smoke, and
   independent review pass.

## UX redesign audit v2 — preparatory design (2026-09-05)

This section records the design decision from the task-based UX audit. It is
documentation-only and does not authorize product-code changes in this
session. Detailed evidence, alternatives, implementation behavior, and the
specification audit are in:

- `docs/history/ux-task-test-v2.md`
- `docs/history/ux-redesign-options-v2.md`
- `docs/history/ux-redesign-spec-v2.md`
- `docs/history/ux-spec-audit-v2.md`

### Goal

Re-evaluate the information architecture from the perspective of a first-time
analysis user. After a rider is selected, the race/category/rider/comparison
context must become compact, the chart must become the primary analysis
surface, and repeated rider/comparison/metric changes must not move the user
to the page top.

### Non-goals

- No product-code, dependency, upstream JSON, route, data-transform, chart
  formula, or deployment change is part of this audit.
- No new analytics, user tracking, export, search, save, authentication, or
  official-result inference is proposed.
- Existing loading, error, not-found, DNF, lapped, sparse-data, and
  unavailable-analysis semantics remain authoritative.

### Resolved design

The recommended direction is an analysis workspace with two derived states:

- `browse`: category and full results are primary; no rider is selected.
- `analyze`: the existing `rider` URL state is present; a compact context bar,
  chart-first main area, and on-demand results/detail surfaces are primary.

The workspace has one page-level scroll container. On desktop (`>=1024px`), a
280–320px control rail sits beside the main area. On mobile, the current rider,
comparison mode, and metric remain in a sticky compact toolbar; rider and fixed
comparison lists open in bounded, focus-managed sheets/dialogs. The DOM order is
`context/status -> ChartTabs -> LapDetailTable -> optional full results` inside
the active workspace. The default chart remains the existing rank view.

Same-race rider, comparison, metric/tab, and lap actions preserve the workspace
anchor and the activating control focus. Category changes and new-route
navigation clear dependent state and may start at the page top. The existing
URL keys remain unchanged; the user-facing word “metric” maps to the existing
`tab` key.

### Architecture and data flow

```text
existing URL + race data
  -> derived browse/analyze workspace mode
  -> compact context + control surface
  -> existing comparison/dataTransform contracts
  -> ChartTabs (primary) -> LapDetailTable (supporting)
```

`RaceViewer` remains the owner of URL state, route intent, and loading
boundaries. `RiderSelector`, comparison controls, and `ChartTabs` remain
focused component boundaries. A future implementation must distinguish
same-analysis scroll-preserving navigation from category/new-route navigation;
CSS-only changes are insufficient to address the observed `router.push()` page
reset.

### Acceptance and validation boundary

The future implementation must satisfy the UX acceptance criteria in
`docs/history/ux-redesign-spec-v2.md`: no forced page-top reset for same-analysis
changes, chart/tab visibility in the target desktop viewport, compact active
configuration, repeated-analysis stability, visible context, 320px/390px
accessibility, and preservation of all existing data/error semantics. Required
validation remains tests, typecheck, lint, build, diff hygiene, browser smoke
at all four viewports, and independent review. At least three first-time users
should then repeat Tasks 1–5 before a broader rewrite is considered.

## UX2-1 implementation design — workspace state and scroll/focus contract

The active implementation slice is limited to the URL/state and interaction
foundation described in `docs/history/ux-redesign-spec-v2.md`. It does not begin the
chart-first, desktop, mobile, or disclosure redesign slices.

- `RaceViewer` remains the single owner of durable race state and classifies
  category changes as new-race navigation, while rider changes within analysis
  and comparison/metric/lap changes are same-workspace updates.
- Same-workspace URL changes use `router.push(href, { scroll: false })`;
  category/new-race changes use explicit normal navigation scroll; loaded
  canonicalization uses `router.replace(href, { scroll: false })`.
- No scroll position is added to the URL. Existing query keys, history entries,
  deep links, unknown query parameters, and data semantics remain unchanged.
- Popstate reconciliation preserves a valid native focus target without forcing
  page scroll. If the target is stale, the current visible tab/control receives
  focus with `preventScroll`; category transitions wait for the new race before
  focusing the category control.
- `RiderSelector` keeps its existing bounded-list selected-row positioning but
  returns focus to the stable compact trigger after an in-analysis selection.

This slice was verified by pure navigation/URL contract tests and a browser
matrix at 1440×900, 1280×720, 390×844, and 320×568 before the UX2-2 layout
work. The resolved UX2-2 design below preserves these contracts.

## UX2-2 implementation design — Desktop analysis workspace (resolved 2026-09-06)

UX2-1 is complete at `d467b08`. This bounded slice changes only the Desktop
active-analysis composition and keeps `RaceViewer` as the owner of URL state,
loading boundaries, and transition semantics.

### Goal and non-goals

- Goal: make context, metric controls, and the existing primary chart visible
  in the initial Desktop viewport while reducing active configuration density.
- In scope: active Desktop result disclosure, context bar, Desktop two-column
  workspace, compact selected-rider presentation, chart-before-lap-detail
  Desktop ordering, and bounded Desktop layout styles.
- Out of scope: UX2-3 Mobile workspace/sheets/compact header, UX2-4 disclosure
  redesign, UX2-5 final regression phase, chart/data formulas, URL keys,
  history semantics, upstream types, or status rules.

### Resolved structure

At `min-width: 1024px`, a valid selected rider derives `analyze` mode. The
existing full results table is wrapped once in a native disclosure and closed
by default; browse mode still shows the existing full table. The active
workspace then renders a compact text context bar followed by a grid with a
280–320px control rail and a flexible primary column. `ChartTabs` is first in
the primary column and `LapDetailTable` follows it. The current mobile DOM
ordering and full-results visibility remain unchanged below `1024px`.

The context bar is intentionally non-sticky in UX2-2 because `RaceHeader` is
already sticky and the initial collapsed-results layout meets chart visibility
without a second overlapping sticky layer. This avoids a new offset contract;
UX2-3 may introduce a measured mobile toolbar later.

### Component/data boundaries

- `RaceViewer`: derives active mode, controls the Desktop-only results
  disclosure and workspace ordering, and passes existing state/callbacks.
- `AnalysisContextBar`: presentation-only text context; it does not own URL or
  data state.
- `RiderSelector`: retains search, bounded list, keyboard labels, compact
  trigger, and UX2-1 focus behavior; entering analysis closes its browse list.
- `ChartTabs` and `LapDetailTable`: retain all data transforms and value
  semantics; only their Desktop visual placement changes.
- No new dependency, route, query key, scroll container, or data field.

### Acceptance and verification

- 1440×900: context + metric tabs + at least a readable chart plot frame are
  visible at initial analysis position with no additional scroll.
- 1280×720: full results and lap detail do not precede the visible chart;
  configuration is not the largest visual region.
- Same-workspace rider/comparison/metric actions preserve UX2-1 scroll/focus/
  URL behavior, including direct links and browser traversal.
- 390×844 and 320×568 keep the pre-UX2-3 mobile composition usable with no
  Desktop sidebar/disclosure leak or horizontal overflow.
- Run `npm.cmd test`, `npx.cmd tsc --noEmit`, `npm.cmd run lint`,
  `npm.cmd run build`, `git diff --check`, and CUA browser smoke.

### UX2-2 specification audit resolutions

The two independent auditors' questions are resolved as follows before code:

- `lg`/`min-width: 1024px` is the sole Desktop boundary. A responsive resize
  retains URL-derived analysis state and the local Desktop results-open
  preference; viewport detection is presentation-only and is not serialized.
- In active Desktop analysis, the results disclosure is placed after the
  workspace, with a native summary trigger and the existing results table
  rendered once inside it. Browse remains full-result-first; below 1024px the
  current full-result placement remains, so UX2-3 is not started.
- The Desktop reading order is context/status, `ChartTabs`,
  `LapDetailTable`, then the visually-left control rail, then optional
  results. CSS grid places the rail left without making configuration the
  first keyboard/screen-reader surface. The context bar carries the primary
  rider/status summary.
- The context always shows race/category/rider position-or-status/
  comparison mode-and-count/metric label. Long values wrap to two lines or,
  only when unavoidable in a compact trigger, use visible ellipsis plus a full
  accessible name.
- Existing results-table internal bounded scrolling is retained. No new page
  or workspace scroll container and no scroll restoration code is added.
- Browser acceptance measures at least 100px of chart plot frame plus the tab
  list at both 1440×900 and 1280×720 without sticky-header obstruction.
- Analysis-unavailable keeps its existing alert/context and omits chart/lap
  detail; only valid active analysis receives chart-first ordering.
- Native disclosure focus remains on its summary; keyboard result-row entry
  retains the UX2-1 heading focus path, and pointer entry does not add a new
  focus steal. Resize does not reset focus, URL, history, or local preference.
- The responsive results surface is structural, not a forced-open `<details>`:
  below `1024px` the Desktop disclosure/summary is not rendered at all and the
  existing full results table is rendered before the analysis workspace in the
  mobile reading order. At or above `1024px`, the same single table is rendered
  after the workspace inside the closed-by-default disclosure. Unmounting the
  mobile branch does not write the Desktop open preference, so a default-closed
  disclosure remains closed after a mobile round trip while an explicitly open
  one reopens on return to Desktop.
- The active analysis children also have an explicit responsive reading order:
  below `1024px` the control rail precedes `LapDetailTable`, which precedes
  `ChartTabs`; at or above `1024px`, `ChartTabs` precedes `LapDetailTable`,
  followed by the control rail. CSS grid only changes Desktop placement of the
  rail and does not rely on CSS order to define the Mobile reading order.

## UX2-3 implementation design — Mobile analysis workspace (resolved 2026-09-06)

UX2-1 and UX2-2 remain the state, URL/history, scroll, focus, and Desktop
presentation boundaries. This slice changes only the active presentation below
`1024px`; browse and Desktop behavior remain separate branches.

### Resolved Mobile structure

Browse keeps the full results table before the analysis entry and the existing
inline rider list. Active Mobile analysis uses this normative DOM and visual
order:

```text
compact context
  → compact rider trigger + comparison disclosure
  → ChartTabs (metric tabs and chart)
  → existing SummaryCard / LapSummaryCard
  → existing LapDetailTable
  → closed results details disclosure
```

The existing results table is rendered once. It is full and before analysis in
browse, and is inside a closed native `details` after the workspace in active
Mobile. Results and lap-detail content are not otherwise redesigned in UX2-3;
UX2-4 owns the later disclosure/content review.

### Rider and comparison controls

The selected rider is always shown in the compact context and a 44px trigger.
The trigger opens a native modal `<dialog>` styled as a bottom sheet. The
dialog uses `showModal()` and therefore makes the page inert and prevents body
scroll while open. Only its bounded rider list scrolls with
`overscroll-behavior: contain`; the sheet is capped at
`min(70dvh, 32rem)` and includes bottom safe-area padding. Search receives
focus on open, Escape/explicit close/backdrop click close the sheet, and the
opener regains focus with `preventScroll` after close. Selecting one rider
updates the existing URL once and closes the sheet. Search text resets on
close; reopening reveals the selected row within the internal list.

Comparison remains an inline native `details`, not a second modal. Its summary
always shows the current mode and count; all mode choices retain the existing
44px targets and URL writer. The disclosure stays open after a mode change so
the user can continue to the pinned-rider picker. Existing fixed IDs, all-mode
limits, and pinned semantics are unchanged. Removing a pinned row returns
focus to the comparison summary only if the removed control disappears.

### Metric, transient state, and navigation

The existing `ChartTabs` remains immediately after the Mobile action row. Its
tab semantics and four metric keys remain unchanged; at narrow widths the tab
strip may scroll internally, but the page never gains horizontal overflow.
Short visual labels may be used only when each tab retains its full accessible
name. Mobile sheet/disclosure open state is local only and never enters the
URL or browser history. Browser Back/Forward traverses the existing URL state;
any open Mobile sheet is closed when the URL key changes, then focus returns to
the current visible trigger when available.

Existing UX2-1 navigation options are retained: first result-row selection
enters the analysis region using its existing navigation behavior; in-analysis
rider, comparison, metric, and lap changes use `scroll: false`. Category/route
changes close transient Mobile UI through unmount/loading and preserve the
existing loading, error, not-found, DNF, lapped, missing-lap, and unavailable
branches. An unavailable rider keeps context and the existing alert but does
not render a chart or lap detail.

### Responsive and accessibility boundary

No additional sticky Mobile toolbar is introduced in UX2-3. The existing
`RaceHeader` remains the only sticky layer, avoiding an unmeasured offset and
preserving usable content at 320px. Resize/hydration changes presentation only;
durable URL state and Desktop disclosure preference are not changed. The
dialog has a labeled title, native modal semantics, visible close control,
Escape and backdrop handling, internal list scroll, and focus return. The
implementation must verify 390px/320px, long names, large lists, virtual
keyboard visibility, safe area, and no page-level overflow.

## UX2-4 implementation design — Results / Lap Detail / supporting information (resolved 2026-09-06)

UX2-4 is a bounded information-hierarchy slice after the UX2-1 state contract,
UX2-2 Desktop workspace, and UX2-3 Mobile workspace. It changes only the
presentation and disclosure state of supporting information. Results, lap
rows, chart calculations, URL keys, comparison eligibility, and AJOCC status
semantics remain unchanged.

### Information hierarchy

The active workspace classifies information as follows:

- **Primary**: race/category/rider/comparison/metric context, the active chart,
  and the existing chart detail panel.
- **Secondary**: selected-rider summary cards, Lap Detail, and the full Results
  table when a user is checking the field or choosing another rider.
- **Tertiary**: explanatory copy and secondary metadata already contained in the
  existing cards/tables. No tertiary data is removed; it remains inside the
  same supporting surfaces when opened.

Results serves both browse and analysis. Browse keeps the existing full table.
In active analysis, Results is an explicit, closed-by-default native `details`
surface with a visible count (`結果表を表示・N名`). The one existing table
remains bounded by its existing `max-h-[32rem] overflow-y-auto` region. The
selected rider remains findable through the existing row highlight,
`aria-pressed` action state, and `分析中` text. Selecting a different rider
from an open active Results surface is explicit navigation back to the
analysis workspace: the disclosure closes, the rider URL is updated through
the existing rider writer, and the workspace is focused/revealed without a
router top reset.

Lap Detail is secondary measured evidence for validating chart trends and
checking individual lap, rank, cumulative, delta, missing, DNF, and lapped
values. It is a native closed-by-default disclosure immediately after the
chart (and after the existing summary cards in the Mobile branch). Its
summary is specific (`ラップ詳細を表示・N周・選手名`, or an explicit no-valid-
measured-laps label). The existing `LapDetailTable` is rendered unchanged
inside the disclosure, so opening it does not remove information or alter
calculation semantics.

### Disclosure state and transitions

Results keeps its existing Desktop/Mobile local preferences. Lap Detail uses a
single local preference shared by the responsive presentation because it is
the same supporting surface; both preferences are initialized closed and are
not serialized. They remain stable across rider, comparison, metric, and lap
changes, and across a responsive resize. Leaving analysis (browse or category
transition) clears both preferences. Browser Back/Forward changes only the
URL-derived analysis state; it does not create, remove, or serialize a
disclosure preference unless the resulting state leaves analysis and the
existing component lifecycle resets it.

Native `summary` semantics provide `aria-expanded`, keyboard open/close, and
summary focus retention. No custom scroll restoration, timeout, `scrollTo`,
or new scroll container is introduced. Opening or closing either supporting
surface does not move the page to the top. Because both surfaces are after the
chart, their height change cannot move the primary chart; only content below
the active disclosure changes. A row selection from active Results is the
explicit navigation exception and may reveal the existing analysis region via
`scrollIntoView`, then focus a visible analysis control.

### Responsive and data boundaries

Desktop retains the UX2-2 chart top target and visual rail. Mobile retains the
UX2-3 rider modal, comparison disclosure, compact context, and chart-first
order. Both widths use the same semantic table content: the existing Results
bounded list and existing Lap Detail responsive labeled rows. No new page-level
horizontal overflow, pagination, virtualization, sticky layer, or production
dependency is introduced. DNF, lap-down, missing/duplicate lap, unavailable,
and no-valid-measured-lap states continue to be rendered by existing data and
status components; a compact summary never converts them into zeroes or new
status categories.

### UX2-4 implementation tasks

1. Add a presentation-only Lap Detail disclosure with an information-scented
   summary and controlled local open state; keep `LapDetailTable` as the sole
   data/table renderer.
2. Add count-bearing Results disclosure summaries and explicit active-result
   rider-selection return behavior without changing the centralized URL writer.
3. Reset/preserve local disclosure state according to the transition contract,
   and retain native focus/scroll semantics.
4. Add pure label/presentation tests and browser smoke for open/close, result-row
   selection, 320px/390px overflow, Desktop chart placement, and UX2-1/2/3
   regressions.

### UX2-4 acceptance additions

- Active initial analysis shows chart/context without the Lap Detail table or
  full Results table occupying the initial supporting area.
- Results and Lap Detail have discoverable labels, preserve all existing data,
  and work in both closed and open states at Desktop and Mobile widths.
- Disclosure open/close and same-workspace state changes do not force page top;
  explicit active-result rider selection returns to the chart workspace.
- Existing table semantics, DNF/lapped/missing values, URL/history, focus,
  44px controls, and horizontal-overflow protections remain intact.

## UX2-5 final validation contract (resolved 2026-09-06)

UX2-5 is a bounded release-readiness verification slice, not a new product
design phase. The public alias `https://ajocc-laptime-viewer.vercel.app/` is
the production acceptance target. A release-ready verdict requires the alias
to serve the tested commit or an artifact-equivalent deployment, all AC1–AC21
to pass, zero P0/P1 findings, required automated validation to pass, and
independent usability and technical review to pass.

The UX2-5 Task 1–7 definitions and AC1–AC21 in the task brief are the current
acceptance source. Fresh use means a clean browser session with no prior app
state. Existing UX2-4 disclosure resolution is authoritative: native
`details` open/close retains focus on its summary and does not programmatically
scroll to a heading. Durable URL state is restored by reload and history;
transient disclosure, focus, scroll, hover, and tooltip state are local.

Only P0/P1 regressions, accessibility/responsive/interaction failures, and
small low-risk blocking fixes may be implemented in this slice. Larger
improvements are backlog items for UX3. Exact viewport measurements that the
connected browser cannot provide must be reported as limitations and must not
be represented as invented evidence.

### UX2-5 human-authorized recovery resolution (2026-09-06)

The recovery is one bounded continuation of the existing UX2-5 task. The
previous `revision_cycles=4` and `max_revision_cycles=3` remain unchanged and
are preserved as failure history; an additive recovery-cycle record is used
instead of resetting either value. The recovery may complete documentation,
validation, one fresh technical review, commit/push, and the final production
smoke only. The technical review happens before commit/push; the public
post-push smoke is the separate AC21 artifact check. It may not start a new
redesign or speculative P2 polish.

The existing usability-first PASS may be reused because the product code is
unchanged and the final public smoke revalidates the integrated behavior. A
new technical reviewer PASS is still mandatory. AC8 remains PASS for the
established keyboard/focus contract; the observed first-entry pointer focus
handoff is explicitly a non-blocking P2 limitation and remains in the UX3
backlog.

AC21 requires all of the following to be recorded after the final commit:
the commit SHA and matching `origin/main` SHA, the production deployment ID,
URL, READY/production state, alias, deployment timestamp, and the required
post-push public smoke covering home/race/category/rider/chart, metric and
comparison changes, Results rider selection, Lap Detail open/close, a mobile
smoke, and a representative deep link.

Closeout is authorized on the current `main` branch by committing the
intended UX2-5 documentation files and pushing `main` to `origin/main` using
normal non-force Git operations.

## UX3-7 consolidated pre-release remediation design (resolved 2026-09-09)

UX3-7 is an implementation and release phase. It consolidates the Owner
Human first-use record `docs/user-testing/ux3-2-participant-post-test-qa-P-A-01.md`,
the Astra/Sol/Terra synthetic records, and the UX3-4/5/6 reports. External
Human pre-release participation remains an evidence limitation and is not a
release gate. Post-release real-user feedback remains required and is not
claimed complete by this phase.

### Goal and non-goals

The goal is to make the existing race-to-analysis flow self-explanatory on a
fresh visit: race context → result/rider → primary chart → comparison →
detailed investigation. The implementation is limited to evidence-backed,
low-risk presentation and discoverability changes.

The phase does not change upstream types, data transforms, chart metric
semantics, step/linear rendering, URL key names, comparison limits, browser
history rules, error boundaries, or production dependencies. It does not add
an event-code search, change DNF/lap-down definitions, delete the selected-lap
detail surface, or add a second sticky toolbar.

### Consolidated decisions

- **IMPLEMENT NOW:** P-A-01 initial-analysis discovery; MR-04 terminology
  scent; MR-05 rider/comparison affordance; the bounded MR-06 chart-visibility
  portion; the bounded MR-07 selected-lap explanation; and the MR-10
  explanatory portion already represented by MR-02.
- **MERGED:** MR-01 remains the shared comparison-identity root cause for
  line/name/legend confusion; MR-02/MR-03 remain the shared metric semantics
  root cause. MR-10 does not authorize a new status definition.
- **ALREADY RESOLVED:** MR-01, MR-02, and MR-03's original UX3-5 changes are
  retained and extended only where the P-A-01 evidence identifies a local
  discoverability gap. POS-01–POS-05 remain regression protections.
- **DEFER WITH SPECIFIC REASON:** MR-08 because changing history semantics
  would conflict with the established URL contract and evidence is divided;
  MR-09 because a search/route feature is not supported by corroborated task
  evidence; MR-11 because it is an evidence gap, not a product defect; and
  MR-12 because a new sticky layer or broad navigation rewrite has higher
  regression risk than the evidence justifies.

### Product behavior

After race data and the normalized category state load, and only when the raw
URL has no `rider` query parameter, the viewer selects the first graphable
rider by the existing displayed result order: ascending numeric
`finalPosition` with stable source order for ties, then the first rider with
`dataQuality === "ok"` and at least one valid checkpoint. A graphable DNF or
lapped rider is eligible because existing status semantics remain authoritative.
The update uses `updateRaceUrlQuery` plus `router.replace(..., { scroll: false
})`, preserves all existing and unknown query parameters, and does not create a
history entry or transfer focus. An explicit valid, stale, or non-graphable
`rider` query remains authoritative under the existing normalization and
unavailable behavior; it is never overwritten by the fresh-entry default. If
no graphable rider exists, the existing unavailable/browse-safe state remains.

The active workspace makes the selected rider a named “注目選手” control and
the comparison control a named “比較する選手” surface. The context summary
includes the selected rider, comparison mode/count, and a compact comparison
name summary: every pinned name, or up to four names followed by `ほかN名` for
a larger numeric set. The chart uses exactly one accessible static line key for
every active metric, with role/name text and deterministic per-rider
line-style/weight markers that do not rely on color; the same dash pattern and
marker shape are rendered by each chart series and its key entry. Fixed riders
support the maximum four pinned riders and numeric context riders support the
maximum ten context riders exposed by `±5` without pattern/marker collisions;
duplicated Recharts legends are removed. For a large “全員”
set, the key may use a bounded aggregate line-count summary while retaining
the existing graph data. The selected-lap panel explains that clicking a chart
point or choosing a lap fixes the per-rider values, while hover remains a
temporary preview. Existing tooltip, detail, sparse-data, and status semantics
remain authoritative.

For this marker contract, “distinct” means that dash patterns and marker shapes
are each independently unique within the supported role cardinality (four fixed
and ten numeric-context riders), not merely unique as combined pairs. Fixed
styles follow the first-seen active fixed-rider ID order; context styles follow
the displayed rider order after primary/fixed classification. The existing
`全員` mode remains limited by the current graphable-rider rule, so the ten-style
contract covers every supported numeric context set and no supported series
cycles an assignment. All normal and active chart dots render the assigned
marker, including crowded mode; crowded context markers use the smaller dot
size already reserved for context rather than being suppressed. The key uses
the same marker mapping and dash values, with an SVG glyph for the marker so
the non-color identity is visually consistent.
The primary rider keeps its dedicated solid `circle` style and does not consume
fixed or context assignment capacity.

The four chart frames and the no-comparison frame use `h-72` on narrow
screens, `sm:h-[22rem]`, and `lg:h-[30rem]`. This is a bounded increase for
P-A-01 chart visibility, not a full-screen chart rewrite; controls and
supporting details remain in the existing flow. No fixed-width element,
page-level horizontal overflow, or additional sticky layer is introduced. All
existing 44px mobile targets, native tabs, disclosures, dialog behavior, and
visible focus styles remain required.

### Affected components and data flow

`RaceViewer` owns the default-rider selection and passes derived rider names
to `AnalysisContextBar`. `RiderSelector`, `ComparisonAdjuster`, and
`ComparisonRiderPicker` own only presentation labels and affordances.
`ChartTabs` owns the static key and selected-lap explanatory copy; the four
chart components keep their existing data and tooltip inputs while dropping
the duplicated built-in legend. `lib/urlState`, `lib/dataTransform`, and
`lib/types` are not changed.

### Edge cases and error behavior

Malformed, stale, unavailable, DNF, lapped, duplicate, missing, and no-lap
records retain existing handling. Auto-selection is skipped when loading,
error, empty, or no graphable riders apply, and it never overwrites an
explicit valid URL rider. Category changes continue to clear rider,
comparison, tab, and lap state before the next category loads.

### Acceptance criteria

1. Fresh race entry reaches a visible, labeled primary analysis chart for the
   first graphable result rider without adding browser history.
2. The selected rider, comparison mode/count, and comparison identity are
   readable without relying on color alone; changing rider, comparison mode,
   fixed riders, metrics, and laps still works.
3. Every chart tab exposes one non-duplicated accessible line key; role/name
   mapping remains available for crowded and non-crowded views.
4. Selected-lap detail explains its action/result relationship and retains
   measured-only semantics.
5. Chart visibility improves at 1440×900, 1280×720, 1024×768 where available,
   and at 390×844/320px class without clipping or horizontal overflow.
6. POS-01–POS-05 and MR-01–MR-03 semantics do not regress; deep link, reload,
   back/forward, disclosure, keyboard, and error/retry behavior remain valid.
7. `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build`, and
   `git diff --check` pass before review.

## UX3-7R Owner Review Remediation REDO

Status: DESIGN — Owner Human remediation effectiveness is the acceptance gate

### Goal

Rework the analysis page around the original P-A-01 Owner Human evidence so
that the released screen visibly communicates the sequence `race context ->
result/rider -> primary chart -> comparison -> detail`. The remediation is
successful only when same-state Before/After screenshots and an independent
fresh visual review show that the original complaints no longer materially
apply.

The prior UX3-7 implementation is historical evidence, not an acceptance
shortcut. It changed labels, chart keys, markers, chart height, and initial
rider selection, but retained the macro page structure that placed a large
header/context stack and a desktop side rail before/alongside the chart. The
redo therefore targets information architecture and visual priority rather
than adding another explanatory label.

### Non-goals

- No data contract, collector, metric formula, URL key, browser history,
  DNF/lap-down semantics, or result status meaning changes.
- No unrelated feature, event-search product expansion, dependency addition,
  or full application rewrite.
- No deletion or modification of the prior UX3-7 report or its historical
  verdict.
- No claim that External Human validation is complete.

### Approved redesign

1. Keep the race/category context compact and visually distinct at the top.
2. When analysis is active, place a compact analysis identity/control deck
   before the chart. It must show the current rider, an explicit change
   action, comparison mode, and visible `X vs Y` identity when comparisons
   exist. Existing rider selection and comparison mechanics remain the
   source of truth.
3. Make the chart the primary full-width surface on desktop and mobile. Put
   metric tabs and the role/name series key adjacent to the chart surface;
   keep the chart's measured plot area large enough to be the dominant visual
   element at 1440x900 and 1280x720.
4. Move summary/supporting information below the primary chart on desktop as
   well as mobile. Keep lap detail and results disclosures reachable below the
   chart, but expose a prominent, plain-language Results action in the race
   context/analysis flow so the result table is discoverable without scanning
   to the page bottom.
5. Keep the existing result table as the authoritative selection surface and
   preserve the existing disclosure, URL, focus, and back/forward behavior.
6. Reduce decorative/container whitespace and repeated labels, but retain
   enough grouping, focus rings, and 44px-class mobile targets for access.

### Visual direction

Use the existing timing-board palette and type system. The distinctive visual
device is a compact race-analysis header with an explicit `MAIN RIDER` /
`COMPARISON` relationship, followed by one large chart stage. Supporting cards
are quieter and lower on the page. This is intentionally a hierarchy change,
not a cosmetic theme change.

### Affected components

- `components/RaceViewer.tsx`: restructure active-analysis order and results
  placement without changing state transitions.
- `components/AnalysisContextBar.tsx`: make the current rider/comparison
  relationship a concise analysis identity surface.
- `components/RiderSelector.tsx`, `components/ComparisonAdjuster.tsx`, and
  `components/ComparisonRiderPicker.tsx`: preserve mechanics while fitting
  them into the new control deck and improving action/result grouping.
- `components/ChartTabs.tsx`: ensure chart stage, tabs, key, and interaction
  guidance are visually adjacent and not pushed below the viewport.
- `components/RaceHeader.tsx` and results disclosure markup: compact race
  context and make Results discoverable in the primary flow.
- Focused tests and the UX3-7R report/evidence only.

### Acceptance criteria

1. On a fresh race entry, the primary chart is visible without an opaque
   empty-analysis step; deep links with an explicit rider remain authoritative.
2. At the top of active analysis, a first-use reviewer can answer without
   exploration: which race, which rider, where to change rider, who is being
   compared, which metric, and which surface is the main chart.
3. The chart is a full-width primary surface with visibly reduced preceding
   whitespace and supporting content below it. The chart key/line identity is
   adjacent and readable, not separated below the viewport.
4. Results are discoverable from the primary flow; selecting a result still
   changes the analysis rider and retains the existing URL/history contract.
5. Comparison add/change/remove controls visibly connect to the `who vs who`
   state. The line key remains text-based and marker/dash-compatible with all
   chart series.
6. P-A-01 negative/improvement records are assessed individually as
   `CLEARLY CHANGED`, `PARTIALLY CHANGED`, or `NO MATERIAL CHANGE`; only the
   first category can pass.
7. Same-state screenshots exist and are visually inspected at 1440x900,
   1280x720, 390x844, and 320x568. No horizontal overflow, clipping, hidden
   fixed content, or broken focus semantics is accepted.
8. MR-01–MR-03, POS-01–POS-05, all functional flows, and current automated
   behavior remain green.

### Validation commands

- `npm test`
- `npx tsc --noEmit`
- `npm run lint`
- `npm run build`
- `git diff --check`
- Exact viewport browser capture/review using Playwright or an equivalent
  Chromium context plus Production smoke after deployment.

### UX3-7R resolved layout and evidence decisions

- Active desktop DOM order is: compact race context (back/category/race
  metadata plus a visible `リザルトを表示` action) → analysis identity/control
  deck → full-width chart stage → lap detail/summary support → Results
  disclosure/table. There is no persistent desktop control rail beside the
  chart. The existing rider and comparison controls move into the deck; their
  callbacks and state ownership do not move out of `RaceViewer`.
- Active mobile DOM order is the same conceptual order. The primary rider
  summary and comparison summary remain visible; detailed rider picker,
  comparison mode options, and pinned-rider search may remain disclosures or
  dialogs. Metric tabs stay attached to the chart. The chart is the first
  large content surface after the deck. No fixed control layer may cover it.
- The Results action is visible in the initial active-analysis flow and opens
  the existing closed disclosure/table. It is not a second results table and
  does not add a URL key. Results selection remains authoritative; selecting a
  row closes the disclosure as today, preserves the existing navigation method,
  and focuses/scrolls the analysis region according to the current
  `RaceViewer` behavior.
- `X vs Y` is implemented as a mode-aware identity sentence: the primary
  rider is always named first; one comparison is named directly; multiple
  comparisons use the first two names plus a bounded count; `全員` and no
  comparison use explicit mode wording. The full role/name series key remains
  the authoritative mapping for every line.
- The series key is adjacent to the chart inside the chart stage, immediately
  after the plot and before interaction/detail content. It may wrap, but must
  not be clipped or create page overflow. The key is included in the visual
  inspection boundary; it is not counted as plot height.
- For Before/After evidence, all four viewports use the same Production URL,
  race/category/rider/metric/comparison/lap state. Before is the released
  UX3-7 alias/deployment and After is the resulting implementation. The
  required state is an explicit rider deep link with default `±2` comparison,
  rank tab, and no pinned lap; a second crowded comparison capture may be
  added for line identity.
- Exact screenshot evidence is a hard UX3-7R acceptance gate. Each viewport
  is reviewed for chart bounds/prominence, preceding whitespace, Results
  action, rider/comparison identity, key wrapping, overflow/clipping, and
  visible focus where interacted. DOM/test evidence alone cannot mark an
  Owner finding CLEARLY CHANGED.
- P-A-01 `NR`, `N/A`, and positive-only answers are documented for traceability
  but are not negative-finding pass/fail records. Negative/improvement answers
  with a concrete complaint are individually tracked; grouped root causes
  may share one implementation only when every source QA remains listed.
- `PARTIALLY CHANGED` and `NO MATERIAL CHANGE` are unresolved Owner findings.
  If either remains for a major complaint, the final verdict is NEEDS
  REVISION even when automated tests and synthetic reviewers pass.

## UX3-7R2 Final Owner Acceptance Closure (active, 2026-09-10)

This section is the current design entry for closing the remaining UX3-7R
Owner findings. The historical UX3-7R report remains immutable. The primary
source is `docs/user-testing/ux3-2-participant-post-test-qa-P-A-01.md`; the
starting classification and prior evidence are recorded in
`docs/user-testing/ux3-7r-owner-review-remediation-redo.md`.

### Goal and non-goals

Close the eight individually tracked remaining complaint units: Q12, Q69,
Q22, Q45, Q68, the two distinct Q27 complaints, and the residual Q03
`stepAfter` meaning complaint. Preserve the UX3-7R macro layout and MR/POS
contracts. Do not rewrite the collector, add a database/account system, add a
production dependency, change URL meanings, or replace measured step charts
with linear interpolation.

### Series option order (UX3-7R2 revision 1)

The Home `MeetSelector` keeps season filtering and the raw series values used
by URL state, but renders the unique series options in a deterministic
north-to-south order. `全日本` is first; the known order is `東北`, `関東`,
`宇都宮`, `前橋`, `野田`, `千葉`, `東京`, `湘南`, `富山`, `信州`, `東海`,
`関西`, `中国`, `もみじ`, `山口`, `四国`, `九州`. `もみじ` is grouped with
the 中国 region. Any future or otherwise unknown series remains selectable and
is placed after the known values using deterministic code-point ordering.
Changing the season still rebuilds the options from that season's meets, and
URL values are not renamed or rewritten.

### Navigation closure

`RaceHeader` remains the only sticky layer. The existing return-to-list action
and category selector move into that header's compact context rows. The link
keeps the existing season/series return query and the selector keeps the
existing category URL/history reset behavior. Race title, category, results
action, and provenance remain visible with the existing narrow-screen
omission/wrapping rules. No second fixed toolbar is introduced.

### Rider-first discovery closure

The home page gains a labeled `選手から探す` surface. A new
`/api/riders/search?q=...` Route Handler uses only the existing `meets.json`
and `data/race-{raceId}.json` source. The server builds a bounded in-memory
TTL index per warm runtime, fetching unique category files with bounded
concurrency and the existing race validation boundary. Search is opt-in after
at least two normalized characters and matches name or rider ID. Matches are
grouped by rider and expose direct meet/category/rider links, limited to a
readable result count. An incomplete scan or source failure is returned as an
explicit warning; an empty result never claims that the rider does not exist.
No new upstream contract or persistent search infrastructure is required.

### Feedback and chart meaning closure

The feedback action remains anonymous and context-preserving, but its entry is
made a visible, labeled page-level utility action at the start of the current
page rather than relying on a desktop corner control or mobile footer alone.
It is not sticky and does not cover analysis content. The rank reading guide
adds one concise sentence explaining that `stepAfter` shows measured rank at
each completed lap as a step, without estimating values between checkpoints.
All existing chart data semantics stay unchanged.

### Acceptance and validation

The final report is `docs/user-testing/ux3-7r2-final-owner-acceptance-closure.md`
and new evidence is stored under `docs/user-testing/evidence/ux3-7r2/`.
Acceptance requires all 38 P-A-01 finding units to be `CLEARLY CHANGED` or a
genuinely architecture-erased `NOT APPLICABLE`, with no `NO MATERIAL CHANGE`,
no release-blocking S2, MR-01–03/POS-01–05 PASS, four exact viewports PASS,
automated checks PASS, the full functional flow PASS, and independent fresh
Astra/Sol/Terra PASS before commit, push, Production deployment, and smoke.

### Audit resolutions and concrete contracts

The eight remaining units are tracked individually even where one design
closes several of them: (1) Q12 list/category context while scrolling, (2) Q69
return-to-list visibility while scrolling, (3) Q22 unknown-meet rider
discovery, (4) Q45 result-table search burden, (5) Q68 unknown-category rider
discovery, (6) Q27-A category control affordance, (7) Q27-B feedback entry
discoverability, and (8) Q03 residual rank-step meaning. Q03's initial-chart
sub-complaint and Q27-A may be recorded as already clearly changed only when
the final matrix and screenshots show the source dissatisfaction is gone.

The sticky context is the existing `RaceHeader` only. It contains one compact
navigation row with the normal link to `listHref` and one category selector row.
The race title/count/results/provenance content remains in the normal flow
immediately below that compact sticky bar so Mobile is not dominated by a
large sticky header. `listHref` is
`/` with only valid `season` and `series` return filters; a direct race link
without context returns to `/`. It does not use browser-back semantics and does
not preserve transient race analysis parameters. The category selector keeps
the current `router.push` reset of rider/comparison/tab/lap. At 320px and
390px, long text wraps, metadata already hidden by the current breakpoint stays
hidden, all actions keep a 44px target, and the header remains the only sticky
layer. Evidence must show the header does not cover the chart or focused
controls after scrolling.

The rider discovery response is a JSON contract:

```ts
type RiderDiscoveryResponse = {
  status: "complete" | "partial";
  query: string;
  results: RiderDiscoveryMatch[];
  scannedSources: number;
  failedSources: number;
  totalSources: number;
  warning?: "source-scan-incomplete";
};

type RiderDiscoveryMatch = {
  riderId: string;
  name: string;
  dataQuality: "ok" | "error";
  totalAppearances: number;
  appearances: Array<{
    meetId: string;
    meetName: string;
    meetDate: string;
    season: string;
    series: string;
    raceId: string;
    categoryId: string;
    categoryName: string;
  }>;
};

The response never embeds a prebuilt URL. The client builds a link from these
validated fields using the existing URL encoding/serialization rules, including
`category`, `rider`, and the season/series return context.
```

`GET /api/riders/search?q=...` returns 400 with
`{ error: "query-too-short", retryable: false }` when the normalized query
has fewer than two Unicode code points, 200 with `status: "complete"` for a
full scan, 200 with `status: "partial"` and a visible warning for mixed source
success/failure or the 20-second scan budget, and 503 with
`{ error: "source-unavailable", retryable: true }` only when no source can be
loaded. Responses send `Cache-Control: no-store`; successful race data is
reused only by the warm-runtime index cache. The index TTL is 10 minutes, the
race loader concurrency is 24, the scan budget is 20 seconds, the result limit
is 20 riders, and each rider returns at most six newest appearances. Partial
indexes are not retained as complete cache entries. A retry starts a new scan.

The index deduplicates source files by `raceId`, orders source metadata by
`meetDate` descending then category order, groups strictly by `riderId`, and
keeps different IDs separate even when normalized names match. It indexes both
`dataQuality: "ok"` and `"error"` riders because the existing race route is
authoritative and already explains analysis-unavailable data. A direct result
link is allowed only for a source whose `raceId` and category match the
corresponding `meets.json` entry and whose race payload passes the existing
shape validation. The destination uses `/race/{meetId}?category={raceId}&rider={riderId}`
plus the existing season/series return context. The race route revalidates
everything; stale links use its existing not-found/error states.

The search UI is idle until submit, requires at least two normalized characters,
uses one labeled input and one 44px button, shows loading/complete/partial/
empty/error states, wraps names and locations without horizontal overflow, and
does not fetch discovery data on initial home load. The user can retry a
partial or 503 response. The feedback action has exactly one rendered entry per
page: a non-sticky labeled utility action at the beginning of the page content;
the old fixed desktop corner and mobile-only footer variants are removed. It
uses the existing snapshot/context and returns to the current path/query after
cancel or successful submission; search text is not added to the feedback
payload. The rank reading guide uses this canonical wording: `各周回終了時点の実測
順位を階段状で示します。線の途中の順位を推定していません。` It is visible
on the rank tab and included in its figure description; no loading/empty chart
is required to show it.

For the dirty worktree, the baseline is the status captured before UX3-7R2
implementation. Existing UX3-7 files that this task must extend may be staged
only as their intended hunks, together with new UX3-7R2 code/tests/report/
evidence. `docs/feedback/feedback-production-activation-report.md`,
`test-results/`, and unrelated UX3-2 input records remain unstaged unless a
new diff proves they are required by this task. No existing user change is
discarded or reverted.

## UX3-7R3 mandatory owner remediation (active change)

### Goal and source of truth

UX3-7R3 fixes all 16 issues reported by Owner Human after Production
inspection. The Owner issue list is the primary acceptance source for this
change; earlier synthetic reviews cannot downgrade an Owner finding. UX3-8 is
not part of this change and must remain `NOT STARTED`.

The initial design audit confirmed that `docs/inputs/` contains no eligible
`.md`/`.txt` input documents. The active specification is therefore this
section, the user-provided UX3-7R3 issue list, the existing product contract,
and the source files named in `docs/IMPLEMENTATION_PLAN.md`.

### Non-goals and compatibility

- Do not redesign the application outside the 16 tracked issues.
- Keep `/`, `/race/[meetId]`, query-state keys, upstream rider/race contracts,
  existing error states, DNF/lap-down semantics, and keyboard/focus behavior.
- Do not add a production dependency, scrape from the viewer, or add a race-ID
  exception for B-02/B-03.
- Preserve unrelated dirty worktree changes; only intended UX3-7R3 hunks may
  be staged.

### Interaction and layout design

The four relevant disclosures (selected lap, lap detail, results, and
comparison riders) use one shared `Disclosure` component. It is a native
`details`/`summary` control with a 44px-class summary target, a visible
ChevronDown/ChevronUp state, synchronized `aria-expanded` and `aria-controls`,
keyboard activation, visible focus, and one continuous bordered container.
When open, the summary receives the separator border and the content remains
inside the same container; closed and open states do not create nested or
double boxes. Mobile comparison uses the same component and interaction
language. Selected fixed comparison riders use a stronger background, border,
and an explicit selected/check label; hover and focus remain distinct.

The home rider search uses a flex row at desktop breakpoints with equal-height
controls, `items-end` alignment, and no negative or compensating margins.
The analysis rider selector puts the up/down controls in the same row as the
selected rider control and aligns their control bottoms/centers without
shrinking the arrow hit areas. The obsolete results-skip action and chart
identity title are removed while accessible chart labels remain. Lap detail
and results tables have no internal max-height/vertical scrolling; the page
document flow owns scrolling.

### URL state and mobile scroll design

Season and series are independent query filters. A season update preserves the
current series patch and lets canonicalization remove it only when it is not a
valid option for the new season. A series update never clears season. All home
query `push` and canonicalization `replace` calls use the App Router
`scroll: false` contract, preserving the current scroll position while keeping
browser history, reload, and back/forward URL state intact. This is one shared
route behavior, not a mobile-only branch.

### Race lap source of truth

The collector (`C:\Users\tai\projects\02_ajocc-data-collector`) adds the
optional `raceLapNumbers` field from the official race's `距離・周回数` metadata
and numbered lap-table header. The viewer validates and prefers this official
complete sequence; old payloads without the field retain a safe fallback that
unions valid measured checkpoint numbers.
The viewer never appends a synthetic rider checkpoint and never maps a race by
ID. This preserves a race's full official lap sequence when a DNF or lap-down
rider has fewer records, including sequences that start at lap 2. The specific
official cross-checks are `data.cyclocross.jp/race/27834` (11 laps),
`data.cyclocross.jp/race/27770` (11 laps), and
`data.cyclocross.jp/race/27160` (8 laps).

Gap-series construction treats a finite zero gap as a measured value and only
omits absent/invalid checkpoints. The chart receives the same authoritative
`raceLapNumbers` array used by its X axis instead of independently deriving a
second axis through a default parameter. This keeps the first measured P2
point in the rendered Recharts payload as well as in the pure transform. A
zero-baseline series receives enough visual emphasis to remain inspectable
when it overlaps the reference line; this does not alter the underlying gap
value or sign. For B-04, the source-backed KNS-256-011 P2 values at measured
laps are the nonzero sequence `+0.9, +16, +20.6, +24.1, +27.5, +23.9, +4.9`;
this target sequence is distinct from the generalized exact finite-gap `0`
retention requirement.

### Error behavior and edge cases

Malformed optional lap metadata is ignored in favor of the existing measured
checkpoint fallback. Duplicate/invalid rider checkpoints remain excluded by
the existing transform rules. Missing leader checkpoints do not create values
for other riders. A finished rider with fewer laps than the leader remains
lap-down, and DNF time-gap rules remain unchanged. Filter canonicalization
removes only invalid combinations, never a valid independent filter. Disclosure
content remains mounted while collapsed so comparison selections persist.

### Acceptance and validation

All D-01 through D-10, M-01 through M-02, and B-01 through B-04 must be
individually `VERIFIED` and `PASS`. The release gate requires the complete
functional flow, MR-01--03, POS-01--05, S0/S1/S2/S3/S4 checks, exact viewports
1440x900, 1280x720, 390x844, and 320x568, and the following commands:

`npm test`; `npx tsc --noEmit`; `npm run lint`; `npm run build`;
`git diff --check`.

Before/after and Production evidence is saved under
`docs/user-testing/evidence/ux3-7r3/`, and the required report is
`docs/user-testing/ux3-7r3-mandatory-layout-and-data-bug-remediation.md`.

### UX3-7R3 audit resolutions and traceability

The Owner-provided issue list in the task request is authoritative even though
the repository did not previously contain a copy. The following matrix is the
active traceability contract; grouped implementation is allowed, but every row
still requires its own observable check and final report row.

| ID   | Observable acceptance                                                                                                                                                                                                                                                          | Owning area                           | Evidence/check                                                    |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------- | ----------------------------------------------------------------- |
| D-01 | Home rider search input and submit control share one aligned desktop row and equal height at 1440x900/1280x720.                                                                                                                                                                | RiderDiscovery                        | desktop-1440-search-alignment.png + source test                   |
| D-02 | Analysis rider selector and ▲/▼ controls share one aligned horizontal group with 44px-class arrow targets.                                                                                                                                                                     | RiderSelector                         | desktop-1440-rider-controls.png + source test                     |
| D-03 | The `注目選手 ... vs ...` chart heading text is absent; accessible chart/card labels remain.                                                                                                                                                                                   | ChartTabs                             | source test + desktop chart evidence                              |
| D-04 | Selected-lap ranking detail and results table have no internal max-height/vertical scroll or clipping; all rows use page flow.                                                                                                                                                 | ChartDetailPanel/RaceResultsTable     | desktop-1440-lap-detail.png + DOM/source check                    |
| D-05 | Selected-lap disclosure has a clickable header, changing chevron, synchronized aria-expanded, keyboard toggle, and clear open/closed styling.                                                                                                                                  | Disclosure/ChartDetailPanel           | desktop-1440-lap-detail.png + accessibility test                  |
| D-06 | Lap-detail trigger and content form one continuous bordered disclosure with no double border.                                                                                                                                                                                  | Disclosure/LapDetailDisclosure        | desktop-1440-lap-detail.png + accessibility test                  |
| D-07 | Results trigger and content use the exact D-06 disclosure pattern.                                                                                                                                                                                                             | Disclosure/RaceViewer                 | desktop-1440-results-disclosure.png + accessibility test          |
| D-08 | Obsolete result-skip UI, handler, and anchor are absent without leaving a gap or breaking navigation.                                                                                                                                                                          | RaceResultsTable/RaceViewer           | source test + functional flow                                     |
| D-09 | Desktop comparison rider picker opens and collapses from an obvious header, keeps selected riders, and reduces chart return distance.                                                                                                                                          | AnalysisControlDeck                   | desktop-1440-comparison-collapsed.png and -expanded.png           |
| D-10 | Fixed comparison riders have stronger selected background/border and explicit check/selected label, distinct from hover/focus.                                                                                                                                                 | ComparisonRiderPicker                 | source test + expanded evidence                                   |
| M-01 | Season/series changes preserve nonzero scroll position, keep URL state/history, and work at 390x844 and 320x568.                                                                                                                                                               | MeetSelector                          | mobile-390-filter-scroll-before-after.png + measured browser test |
| M-02 | Mobile comparison disclosure has clear chevron, visual state, aria-expanded, keyboard/tap target of at least 44px.                                                                                                                                                             | Disclosure/MobileComparisonDisclosure | mobile-390-comparison-closed.png and -open.png                    |
| B-01 | Season-only, series-only, combined intersection, clear, reload, back, and forward all preserve intended independent query state.                                                                                                                                               | MeetSelector/urlState                 | regression test + Production flow                                 |
| B-02 | Official sequence for race 27834 is 1..11; selected rider data contains the final valid lap after parser fix; no race-ID branch.                                                                                                                                               | collector/parser + viewer transform   | bug-b02-lap-count.png + official URL                              |
| B-03 | Official sequence for race 27770 is 1..11 (the table's measured columns begin at 2); selected rider data contains the final valid lap after parser fix; no race-ID branch.                                                                                                     | collector/parser + viewer transform   | bug-b03-lap-count.png + official URL                              |
| B-04 | Race 27160 / KNS-256-011 gap series contains P2's source-backed nonzero measured values `+0.9, +16, +20.6, +24.1, +27.5, +23.9, +4.9` at matching laps and renders the series inspectably; the generalized exact finite-gap `0` retention contract remains separately covered. | dataTransform/GapChart                | bug-b04-gap-chart.png + regression test                           |

For `raceLapNumbers`, a valid value is a non-empty array of finite,
safe, positive integers in strictly increasing source order. Non-contiguous
sequences and sequences beginning at 2 are valid for backward-compatible
upstream payloads, but the current collector emits the complete official
sequence beginning at 1 from `距離・周回数` (for example 1..11). `StartLoop` is
a parser control column, not an additional numbered lap. If the optional field
is absent or fails any validation, the viewer falls back to the sorted union of
valid measured checkpoints. It never sorts, deduplicates, or partially accepts
a malformed metadata array, and it never creates a rider checkpoint for an
official lap with no measured value. Such a lap remains on the chart axis and
is shown as missing in detail/tooltip surfaces.

The collector parser and three cross-check payloads (`data/race-27834.json`,
`data/race-27770.json`, and `data/race-27160.json`) are owned by the separate
collector repository and are regenerated only for this shared parser/data
contract. The 27834 and 27770 payloads must gain valid lap 11 records after
the `H:MM:SS` clock-parser correction. Their official axis is 1..11 even when
the table begins its measured columns at 2; 27160 remains an 8-lap axis and is
used to guard against a universal `+1` patch. Unmeasured axis positions remain
null/missing; no rider lap is fabricated. A collector commit is reported
separately from the viewer commit when both repositories are changed.

S-level reporting follows the existing UX3-2 definitions: S0 blocker, S1
serious, S2 moderate, S3 minor, S4 preference. UX3-7R3 is a deterministic
Owner acceptance/release gate, not a new participant study; the report records
S0 through S4 counts for newly observed regressions and requires S0=S1=0.
MR-01--03 and POS-01--05 are protected by observable regression checks, not
reclassified by the 16 Owner rows.

Evidence is accepted per matrix row: UI rows use the named local exact-viewport
screenshots plus browser assertions; data rows use the named regression test,
live official URL cross-check (when network is available), and final
Production screenshot/value. “Before” means the current released alias and is
only contextual; all final After evidence and smoke checks must use the new
Production deployment for the pushed UX3-7R3 commit.

## Active design — Cross-repository LapOut / 80%Out annotated-rank compatibility (2026-09-14)

### Goal and status

Additive support is required for official rank cells that begin with a numeric
rank and carry a non-empty note (for example `LapOut` or `80%Out`). This design
is approved before implementation. The released viewer remains unchanged
until the ordered viewer-guard, collector, data, and Production steps in
`docs/IMPLEMENTATION_PLAN.md` complete.

### Canonical parser contract

The collector reads the rank cell through DOM `textContent`; HTML markup is
never stored, transported, or rendered as a label. The accepted grammar is a
positive, safe integer prefix in ASCII digits, optionally followed by a
non-empty note. Full-width digits may be explicitly normalized to ASCII for
the numeric parse, but this does not rewrite the source label. Outer incidental
whitespace may be trimmed for matching and display; internal source text is
preserved.

The mapping is deliberately narrow:

1. A pure positive numeric cell is `status: "finished"`.
2. The existing literal `DNF` cell is `status: "dnf"`.
3. A positive numeric prefix plus any non-empty suffix is
   `status: "annotated-rank"`. `LapOut`, `80%Out`, and future suffixes have no
   implicit meaning in the viewer.
4. `DNS`, `DSQ`, `OTL`, and unknown/non-numeric-leading cells are not accepted
   by this rule, are not mapped to a known status, and remain collector
   diagnostics/exclusions as today.

### Limited B — known numeric-less exclusions (approved 2026-09-15)

The strict validator's known-excluded diagnostic set retains the existing `?`,
`DNS`, `DSQ`, and `OTL` cases and adds exactly `FIN`, `FIN/OPEN`, `DNS/OPEN`,
and `DNF/OPEN`. These four numeric-less source labels remain excluded from
`riders`, `finalPosition`, `officialPositionLabel`, and all chart or graphable
selection surfaces. Their counts remain in inventory status diagnostics, and
these known exclusions are non-fatal to strict validation. No separate
numeric rank column is inferred or required.

The exact standalone `DNF` parser branch is unchanged: literal `DNF` remains
the existing imported `status: "dnf"` rider with its current graphability
rules. The known numeric-less cases must not be absorbed before that branch.
Every other unknown or malformed input, including control-character and
overflow values, remains strict-fatal. The annotated-rank contract remains
unchanged: only a positive numeric prefix plus a non-empty suffix enters
`status: "annotated-rank"`.

Before the collector correction, review the artifacts and tests. Then force
regeneration from the beginning for `2024-25` and `2025-26`, and verify
`2023-24` strict consistency with the new validator. Do not publish
intermediate diffs or temporary preloaded data. Only after all data is strict
and reviewed may the collector and viewer use normal commits/pushes, followed
by Raw-source verification and viewer Production smoke.

### Confirmed lap-time regression gate — global C0 sentinel / LF (2026-09-15)

The regeneration review confirmed a separate parser/data-integrity regression:
the global C0 sentinel was replaced with LF, after which all lap-time values in
the affected generated artifacts became `null`. This must not be classified as
legitimate sparse data or as a race with no measured laps. Sentinel matching is
exact. Whitespace, including LF and whitespace-only source cells, is excluded
from the sentinel grammar; whitespace must not be promoted to a sentinel,
clock value, zero, or inferred lap.

The collector regression fixtures are source-backed newline-time values and
the representative race artifacts `24579` and `25888`. They must retain
clock-like values as non-null usable measured laps, while continuing to omit
missing/invalid values without interpolation. The hard quality-gate failure is
exactly `clock-like source values >= 1 AND accepted riders >= 1 AND usable laps == 0`:
the source lap table has one or more clock-like values, one or more accepted
riders, and zero usable laps after normalization, regardless of otherwise
valid JSON shape. The artifact is rejected and cannot be published.

Recovery is ordered and mandatory: stop publication, restore generated
artifacts from the last known-good `origin` revision, and only then regenerate
from source after the parser correction. Generated JSON is never hand-repaired,
and partial or contaminated local output is never used as the next regeneration
input. The newline-time, `24579`, `25888`, and zero-usable-lap checks must pass
before any regenerated artifact is eligible for publication.

The additive rider shape is:

- `finalPosition: number` remains the finite positive internal numeric key for
  stable sort, numeric `±N` neighbor selection, and URL/state restoration. It
  is not the official display string.
- `officialPositionLabel?: string` contains the rank cell's non-HTML DOM
  `textContent` for table/picker display. An `annotated-rank` rider requires a
  non-empty string; legacy `finished`/`dnf` payloads may omit it.
- `status` gains only the exact `annotated-rank` value in addition to the
  existing `finished | dnf` values. Unknown status strings remain invalid at
  the viewer data boundary.

The viewer's runtime shape guard is therefore additive and backward
compatible: it accepts old payloads and the exact new shape before any
collector payload uses the new status. Malformed optional labels, non-safe
numeric prefixes, and unsupported statuses retain the existing
`invalid-data`/diagnostic behavior. Viewer components render the label as a
text node and never use an HTML-string insertion path.

### Selection, display, and measurement semantics

- An `annotated-rank` rider is graphable when `dataQuality === "ok"` and it
  has at least one valid checkpoint. It then participates in primary rider
  selection, fixed comparison, numeric `±N` selection, chart series, and URL
  restoration. A quality-error or no-checkpoint row stays visible but is not
  graphable, preserving the existing analysis-unavailable message.
- Results and rider-picker rank cells show `officialPositionLabel` for an
  annotated rider. The suffix is not interpreted as DNF, lap-down, DNS, DSQ,
  OTL, finish percentage, or any other status. Existing DNF and finished
  lap-down rules remain authoritative; an annotated rider does not create a
  second status model.
- `finalPosition` may be used for ordering and numeric neighbor calculations,
  but it is never substituted for the official label in those surfaces.
  Existing DNF internal numbering remains hidden as an official rank.
- Checkpoints are measured points. No rider checkpoint or chart value is
  inferred after the last measured point. Gap values are available only for a
  same-lap pair of valid measured checkpoints; missing leader/target points
  remain missing. Step/linear line choices and `connectNulls={false}` remain.
- The existing `all` guard remains: it is available only when graphable riders
  are eight or fewer. Public `/` and `/race/[meetId]` routes, loading,
  network/http/invalid-data/not-found recovery, DNF/lap-down behavior,
  responsive controls, and security boundaries are not changed.

### Cross-repository release and regeneration

This change is the one approved exception to the established collector-first
sequence. The release order is strictly:

1. Implement and release the viewer additive guard while old collector payloads
   still work; run the viewer required checks and obtain an independent review
   `PASS` for that bounded change.
2. Implement the collector parser/type/test changes, publish them normally,
   and regenerate only parser-owned data from source HTML (never hand-edit a
   generated JSON row). Run collector tests, typecheck, integrity validation,
   and `git diff --check`; preserve unrelated collector work.
3. Verify representative regenerated payloads and raw-source rank-cell
   cross-checks, then run the viewer's complete Production smoke against the
   new data. Any malformed/unknown source status must be visible in diagnostic
   counts and must not be silently reclassified.

The collector repository has no standard product source-of-truth documents;
this viewer's PRODUCT, DESIGN, IMPLEMENTATION_PLAN, and SPEC_AUDIT sections
are the cross-repository contract. Collector implementation, regeneration,
and validation must reference these sections and report the separate
collector/viewer commit SHAs.

### Boundaries and acceptance

No product behavior outside the additive rank field/status is authorized by
this design. Do not change routes, URL keys, DNF/lap-down/all limits, chart
interpolation, error taxonomy, security handling, or unrelated generated
artifacts. Before release, tests must cover pure numeric, literal DNF,
annotated numeric prefixes (`LapOut`, `80%Out`, and an unknown suffix),
non-numeric-leading DNS/DSQ/OTL/unknown exclusions, malformed labels,
graphable and unavailable annotated riders, official-label table/picker
display, URL restoration, no post-final-lap inference, and same-lap-only gaps.
The implementation is complete only after the required viewer and collector
checks, independent reviewer `PASS`, normal commits/pushes (no force), final
Production deployment, and Production smoke are all recorded.

## UX3-7R3 bounded follow-up — Desktop rider close affordance and active chart tab visibility (2026-09-18)

### Goal and approval boundary

This is a small presentation/accessibility follow-up to the active analysis
workspace. It is approved for implementation only in the two bounded areas
below: the Desktop inline `RiderSelector` open state and the active metric tab
in `ChartTabs`. It does not reopen the completed data, routing, disclosure,
mobile, or chart-semantics decisions recorded above.

### Desktop rider selector

At the existing Desktop breakpoint (`min-width: 1024px`), the open inline
rider list must expose an explicit close control at its upper edge. The
control shows the current selected rider name together with a visible close
affordance, is at least 44px high, and closes the list on pointer activation
and on Enter or Space. Escape also closes the open list. Closing clears the
transient search query, keeps the existing `aria-expanded`/`aria-controls`
contract, and returns focus to the compact selected-rider trigger. Selecting a
rider keeps the existing URL/history, selection, ordering, and focus behavior.
The control must remain usable with long names and must not create page-level
horizontal overflow. The Mobile rider modal and its bottom-sheet/keyboard
behavior are unchanged; this follow-up does not add a second mobile control or
change mobile disclosure/state design.

### Active chart tab

The active `ChartTabs` trigger must be unmistakable without relying on color
alone. In addition to its existing accessible selected-tab semantics, the
active tab uses a filled treatment, bold label, and a visible 2–3px underline
that remains legible against the tab strip. The chart context explicitly says
`表示中: 指標名` using the active metric's existing label. Inactive tabs keep
their current labels and keyboard operation. The four existing metric keys,
URL/history `tab` state, active chart data, reading-guide text, mobile tab-strip
behavior, and shared `ui/tabs` semantics remain unchanged.

### Acceptance and verification

- Desktop open rider selection shows the upper close control with the current
  rider name, a 44px-class target, visible focus, pointer/Enter/Space/Escape
  closure, cleared search text, focus return, and preserved aria state.
- Desktop closed selection and all mobile selection/modal paths retain their
  current labels, URL/history behavior, comparison state, and responsive
  layout; no page-level horizontal overflow is introduced at 1440px, 1280px,
  390px, or 320px-class widths.
- Each chart tab exposes one active trigger with filled background, bold text,
  a 2–3px underline, and the visible `表示中: 指標名` context; switching tabs
  still preserves the existing metric state and active/pinned lap behavior.
- Verification must cover focused keyboard interaction and rendered markup/
  styles for both components, followed by `npm test`, `npx tsc --noEmit`,
  `npm run lint`, `npm run build`, `git diff --check`, and the existing browser
  viewport smoke. No production dependency, upstream field, route/query key,
  or mobile design change is authorized by this follow-up.
