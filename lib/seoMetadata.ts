import type { Metadata, MetadataRoute } from "next";
import type { MeetEntry } from "@/lib/types";

export const SITE_ORIGIN = "https://ajocc-laptime-viewer.vercel.app";

export const HOME_PAGE_TITLE =
  "AJOCCシクロクロスの大会結果・ラップグラフ | AJOCCラップタイムビューア";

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

export function getMeetPageMetadata(meet: MeetMetadataInput): Metadata {
  const encodedMeetId = getEncodedMeetId(meet.meetId);
  const canonical = encodedMeetId ? `/race/${encodedMeetId}` : undefined;
  const title = `${meet.meetName}のシクロクロス結果・ラップグラフ`;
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
    ...encodedMeetIds.map((meetId) => ({
      url: `${SITE_ORIGIN}/race/${meetId}`,
      priority: 0.7,
    })),
  ];
}

export function getRobotsMetadata(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${SITE_ORIGIN}/sitemap.xml`,
  };
}
