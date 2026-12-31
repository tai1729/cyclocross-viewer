import type { Metadata } from "next";
import { HomeExperience } from "@/components/HomeExperience";
import {
  getWebSiteJsonLd,
  HOME_PAGE_DESCRIPTION,
  HOME_PAGE_TITLE,
  serializeJsonLd,
  SITE_OPEN_GRAPH,
} from "@/lib/seoMetadata";

export const metadata: Metadata = {
  title: { absolute: HOME_PAGE_TITLE },
  description: HOME_PAGE_DESCRIPTION,
  alternates: { canonical: "/", types: { "application/rss+xml": "/feed.xml" } },
  openGraph: {
    ...SITE_OPEN_GRAPH,
    title: HOME_PAGE_TITLE,
    description: HOME_PAGE_DESCRIPTION,
    url: "/",
  },
};

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-col gap-4 px-4 py-3 sm:px-6 sm:py-4 xl:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(getWebSiteJsonLd()) }}
      />
      <header aria-labelledby="home-page-heading" className="max-w-4xl">
        <h1
          id="home-page-heading"
          className="text-2xl font-bold tracking-tight text-ink max-[374px]:text-xl sm:text-3xl"
        >
          AJOCC <span className="text-flag">ラップタイムビューア</span>
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          AJOCC公認大会のカテゴリー別リザルトを探し、選手の順位やラップタイムの推移をグラフで確認できます。
        </p>
      </header>
      <HomeExperience />
    </main>
  );
}
