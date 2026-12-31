import type { Metadata, MetadataRoute } from "next";
import type { SharedView } from "@/lib/sharedRider";
import type { MeetEntry } from "@/lib/types";

export const SITE_ORIGIN = "https://ajocc-laptime-viewer.vercel.app";

export const HOME_PAGE_TITLE =
  "AJOCC ラップビューア｜シクロクロスの大会結果・ラップグラフ";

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

/** v は絵柄の版。共有先が古い画像を覚えているため、絵柄を変えたら上げる。 */
export const SHARE_IMAGE_PATH = "/api/og?v=2";

/** 共有リンクの選手・カテゴリーをページ名と画像に反映する。canonical は大会ページのまま。 */
export function getMeetPageMetadata(
  meet: MeetMetadataInput,
  view: SharedView | null = null,
  viewQuery: { category?: string; rider?: string } = {},
): Metadata {
  const encodedMeetId = getEncodedMeetId(meet.meetId);
  const canonical = encodedMeetId ? `/race/${encodedMeetId}` : undefined;
  const title = view
    ? [view.rider && `${view.rider.name}（${view.rider.positionLabel}）`, view.categoryName, meet.meetName]
        .filter(Boolean)
        .join("・")
    : `${meet.meetName}のシクロクロス結果・ラップグラフ`;
  const image = `${SHARE_IMAGE_PATH}&${new URLSearchParams({
    meet: meet.meetId,
    ...(view && viewQuery.category ? { category: viewQuery.category } : {}),
    ...(view?.rider && viewQuery.rider ? { rider: viewQuery.rider } : {}),
  })}`;
  const description = `${meet.meetDate}開催の${meet.meetName}。AJOCCカテゴリー別リザルトと、選手の順位・ラップタイムの推移を確認できます。`;

  return {
    title,
    description,
    ...(canonical ? { alternates: { canonical } } : {}),
    openGraph: {
      type: "website",
      title,
      description,
      ...(canonical ? { url: canonical } : {}),
      images: [{ url: image, width: 1200, height: 630 }],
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
