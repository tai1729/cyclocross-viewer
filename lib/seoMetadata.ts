import type { Metadata, MetadataRoute } from "next";
import type { SharedView } from "@/lib/sharedRider";
import type { MeetEntry } from "@/lib/types";

export const SITE_ORIGIN = "https://ajocc-laptime-viewer.vercel.app";

export const SITE_NAME = "AJOCC ラップタイムビューア";

export const HOME_PAGE_TITLE = `${SITE_NAME}｜シクロクロスの大会結果・ラップグラフ`;

export const HOME_PAGE_DESCRIPTION =
  "AJOCC公認シクロクロスの大会・カテゴリー別リザルトを確認し、選手の順位やラップタイムをグラフで比較できます。";

type MeetMetadataInput = Pick<MeetEntry, "meetId" | "meetName" | "meetDate">;

export function getEncodedMeetId(meetId: unknown): string | null {
  if (typeof meetId !== "string" || meetId === "" || meetId.trim() !== meetId) {
    return null;
  }

  try {
    return encodeURIComponent(meetId);
  } catch {
    return null;
  }
}

/** 全ページ共通の共有画像。共有先が古い画像を覚えているため、絵柄を変えたら v を上げる。 */
export const SHARE_IMAGE_PATH = "/share-image.png?v=2";

/** Next.js は openGraph を丸ごと上書きするため、独自に書くページでもこれを展開する。 */
export const SITE_OPEN_GRAPH = {
  type: "website",
  locale: "ja_JP",
  siteName: SITE_NAME,
  images: [{ url: SHARE_IMAGE_PATH, width: 1200, height: 630 }],
} satisfies Metadata["openGraph"];

/** 検索結果に出るサイト名を伝える（トップだけに置く）。 */
export function getWebSiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    alternateName: ["AJOCCラップタイムビューア", "AJOCC Laptime Viewer"],
    url: `${SITE_ORIGIN}/`,
    inLanguage: "ja",
  };
}

/** 共有リンクの選手・カテゴリーをページ名に反映する。canonical は大会ページのまま。 */
export function getMeetPageMetadata(
  meet: MeetMetadataInput,
  view: SharedView | null = null,
): Metadata {
  const encodedMeetId = getEncodedMeetId(meet.meetId);
  const canonical = encodedMeetId ? `/race/${encodedMeetId}` : undefined;
  const title = view
    ? [view.rider && `${view.rider.name}（${view.rider.positionLabel}）`, view.categoryName, meet.meetName]
        .filter(Boolean)
        .join("・")
    : `${meet.meetName}のシクロクロス結果・ラップグラフ`;
  const description = `${meet.meetDate}開催の${meet.meetName}。AJOCCカテゴリー別リザルトと、選手の順位・ラップタイムの推移を確認できます。`;

  return {
    title,
    description,
    ...(canonical ? { alternates: { canonical } } : {}),
    openGraph: {
      ...SITE_OPEN_GRAPH,
      title,
      description,
      ...(canonical ? { url: canonical } : {}),
    },
  };
}

export function getSitemapEntries(
  meets: readonly Pick<MeetEntry, "meetId">[],
): MetadataRoute.Sitemap {
  const encodedMeetIds = [
    ...new Set(
      meets
        .map((meet) => getEncodedMeetId(meet.meetId))
        .filter((meetId): meetId is string => meetId !== null),
    ),
  ];

  return [
    { url: `${SITE_ORIGIN}/`, priority: 1 },
    { url: `${SITE_ORIGIN}/help`, priority: 0.5 },
    { url: `${SITE_ORIGIN}/about`, priority: 0.5 },
    ...encodedMeetIds.map((meetId) => ({
      url: `${SITE_ORIGIN}/race/${meetId}`,
      priority: 0.7,
    })),
  ];
}

/** 会場はデータにないため入れない。 */
export function getMeetJsonLd(meet: MeetMetadataInput) {
  const url = `${SITE_ORIGIN}/race/${getEncodedMeetId(meet.meetId) ?? ""}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "SportsEvent", name: meet.meetName, startDate: meet.meetDate, sport: "Cyclo-cross", url },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "大会一覧", item: `${SITE_ORIGIN}/` },
          { "@type": "ListItem", position: 2, name: meet.meetName, item: url },
        ],
      },
    ],
  };
}

/** script 要素を閉じられないよう < を置き換える。 */
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export function getRobotsMetadata(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${SITE_ORIGIN}/sitemap.xml`,
  };
}
