import type { Metadata } from "next";
import { HomeExperience } from "@/components/HomeExperience";
import { HOME_PAGE_DESCRIPTION, HOME_PAGE_TITLE } from "@/lib/seoMetadata";

export const metadata: Metadata = {
  title: { absolute: HOME_PAGE_TITLE },
  description: HOME_PAGE_DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    title: HOME_PAGE_TITLE,
    description: HOME_PAGE_DESCRIPTION,
    url: "/",
  },
};

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-col gap-4 px-4 py-3 sm:px-6 sm:py-4 xl:px-8">
      <header aria-labelledby="home-page-heading" className="max-w-4xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-flag">
          AJOCC CYCLOCROSS
        </p>
        <h1
          id="home-page-heading"
          className="mt-1 text-lg font-semibold tracking-tight text-ink sm:text-2xl"
        >
          AJOCCシクロクロスの大会結果をラップグラフで比較
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          AJOCC公認大会のカテゴリー別リザルトを探し、選手の順位やラップタイムの推移をグラフで確認できます。
        </p>
      </header>
      <HomeExperience />
    </main>
  );
}
