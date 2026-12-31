import type { Metadata } from "next";
import Link from "next/link";
import { BackToListLink } from "@/components/BackToListLink";
import { SITE_ORIGIN } from "@/lib/seoMetadata";

export const metadata: Metadata = {
  title: "使い方と用語",
  description: "AJOCC ラップタイムビューアの使い方と、順位%・80%Out・昇格圏などの用語の説明。",
  alternates: { canonical: "/help" },
};

const LINK = "rounded-sm text-flag underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
const H2 = "text-lg font-bold text-ink";

const STEPS = [
  ["大会を選ぶ", "一覧から大会を開きます。シーズン・シリーズ・大会名で絞り込めます。"],
  ["カテゴリーを選ぶ", "大会ページの上部で、見たいカテゴリーに切り替えます。"],
  ["選手を選ぶ", "結果表の行を押すと、その選手が注目選手になります。「＋」を押した選手は比較に加わります。"],
  ["グラフで比べる", "順位・タイム差・ラップ差・ラップ・ラップ順位を切り替えます。グラフを押すと、その周回の値が出ます。"],
  ["スマホでの移動", "大会ページでは、画面を左右にスワイプしても「結果」「まとめ」「グラフ」を行き来できます。"],
] as const;

const TERMS = [
  ["順位%", "順位 ÷ 出走人数の割合です（小数は切り捨て）。小さいほど上位です。DNFの選手には付きません。"],
  ["トップ差", "1位の選手とのタイム差です。「-1周」は、1位より1周少なく終えたことを表します。"],
  ["DNF", "途中でレースを終えた選手です。完走者としての順位は付きません。"],
  ["80%Out・LapOut", "公式リザルトで順位に添えられている注記です。このサイトでは公式の表記をそのまま示し、周回遅れなどの判定は加えていません。"],
  ["昇格圏", "上のカテゴリーへ上がる目安の順位です。データに昇格ラインがあるレースだけに表示します。正式な昇格の扱いは公式の発表を確認してください。"],
  ["前後", "「±2」などの範囲で自動的に選ばれた、順位が近い選手です。自分で選んだ比較相手には「✓」が付きます。"],
  ["タイム差", "1位の選手との差の移り変わりです。"],
  ["ラップ差", "1周ごとの、基準の選手とのタイムの差です。"],
  ["ラップ順位", "その1周だけのタイムを、速い順に並べた順位です。レース中の順位とは異なります。"],
  ["ラップのばらつき", "1周目を除くラップの標準偏差を、平均で割った値です。小さいほどペースがそろっています。"],
  ["カテゴリー名", "ME・WEは男女エリート、MM・WMはマスターズ、MU・WUは年齢別、CKはキッズです。表記はシーズンによって変わります。"],
  ["AJOCCコード", "選手ごとに付いている番号です。同じ氏名の選手を見分けるときに使えます。"],
] as const;

export default function HelpPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-3 text-sm leading-relaxed sm:px-6">
      <BackToListLink />
      <h1 className="text-2xl font-bold text-ink">使い方と用語</h1>
      <section className="flex flex-col gap-2">
        <h2 className={H2}>使い方</h2>
        <ol className="flex list-decimal flex-col gap-2 pl-5">
          {STEPS.map(([title, text]) => (
            <li key={title}><strong className="text-ink">{title}</strong><br />{text}</li>
          ))}
        </ol>
        <p>
          自分の成績をまとめて見るには、一覧の「選手から探す」で氏名を検索し、「全成績」を開きます。お気に入りに登録すると、一覧と大会ページからすぐ開けます。
        </p>
      </section>
      <section id="rss" className="flex scroll-mt-4 flex-col gap-2">
        <h2 className={H2}>新着大会のお知らせ（RSS）</h2>
        <p>
          RSSは、サイトの更新をアプリに知らせる仕組みです。FeedlyやInoreaderなどの「RSSリーダー」に次のURLを登録すると、新しい大会の結果が載ったときにアプリに届きます。
        </p>
        <p>
          <a href="/feed.xml" className={`${LINK} break-all`}>{`${SITE_ORIGIN}/feed.xml`}</a>
        </p>
        <p>
          ブラウザで直接開くと文字の羅列に見えますが、故障ではありません。アプリが定期的に確認する方式のため、届くまで時間がかかることがあります。
        </p>
      </section>
      <section id="glossary" className="flex scroll-mt-4 flex-col gap-2">
        <h2 className={H2}>用語</h2>
        <dl className="divide-y divide-paper-line border-y border-paper-line">
          {TERMS.map(([term, text]) => (
            <div key={term} className="grid gap-x-4 py-2 sm:grid-cols-[10rem_1fr]">
              <dt className="font-semibold text-ink">{term}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </section>
      <p>
        データの出典は<Link href="/about" className={LINK}>このサイトについて</Link>にあります。
      </p>
    </main>
  );
}
