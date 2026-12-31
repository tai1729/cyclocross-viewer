import type { Metadata } from "next";
import Link from "next/link";
import { BackToListLink } from "@/components/BackToListLink";

export const metadata: Metadata = {
  title: "このサイトについて",
  description: "AJOCC ラップタイムビューアのデータの出典、更新の頻度、連絡先について。",
  alternates: { canonical: "/about" },
};

const LINK = "rounded-sm text-flag underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50";
const H2 = "text-lg font-bold text-ink";

export default function AboutPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-3 text-sm leading-relaxed sm:px-6">
      <BackToListLink />
      <h1 className="text-2xl font-bold text-ink">このサイトについて</h1>
      <section className="flex flex-col gap-2">
        <h2 className={H2}>非公式のサイトです</h2>
        <p>
          AJOCC ラップタイムビューアは、個人が開発している非公式のサイトです。AJOCC（日本シクロクロス競技主催者協会）や各大会の主催者が運営するものではありません。
          正式な結果は公式リザルトで確認してください。
        </p>
      </section>
      <section className="flex flex-col gap-2">
        <h2 className={H2}>データの出典と更新</h2>
        <p>
          大会・選手・ラップタイムは、AJOCCが公開しているリザルト（
          <a href="https://data.cyclocross.jp" target="_blank" rel="noreferrer" className={LINK}>data.cyclocross.jp</a>
          ）から取得しています。大会の開催後に自動で取り込みます。公式の公開が遅いときや、後から訂正されたときは、反映まで時間がかかることがあります。
        </p>
        <p>計測されていない周回や順位は、推定せずに「—」や空白で示します。</p>
      </section>
      <section className="flex flex-col gap-2">
        <h2 className={H2}>選手の情報とお気に入り</h2>
        <p>
          掲載しているのは、公式リザルトで公開されている氏名・AJOCCコード・成績だけです。選手ごとのページは、検索エンジンに載せない設定にしています。
        </p>
        <p>
          氏名や成績そのものの訂正・削除は、元になっている公式リザルトの運営者（AJOCCや大会の主催者）へご連絡ください。このサイトでの掲載について相談がある選手や保護者の方は、下の連絡先からお知らせください。
        </p>
        <p>お気に入りの選手は、お使いのブラウザの中だけに保存します。サイトには送信しません。</p>
      </section>
      <section className="flex flex-col gap-2">
        <h2 className={H2}>アクセス数の計測</h2>
        <p>
          どのページがどれくらい見られているかを知るため、Vercel Web Analyticsでアクセス数を計測しています。Cookieは使わず、個人を特定しません。どの選手を見たかも記録しません。
        </p>
      </section>
      <section className="flex flex-col gap-2">
        <h2 className={H2}>連絡先</h2>
        <p>
          データの誤り、掲載内容についての相談、不具合の報告は、
          <Link href="/feedback" className={LINK}>ご意見フォーム</Link>
          から送ってください。
        </p>
      </section>
    </main>
  );
}
