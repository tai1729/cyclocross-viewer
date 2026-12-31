import { formatMeetName } from "@/lib/meetName";
import { getEncodedMeetId, SITE_ORIGIN } from "@/lib/seoMetadata";
import type { MeetEntry } from "@/lib/types";

const FEED_SIZE = 30;

function escapeXml(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function buildFeed(meets: readonly MeetEntry[]): string {
  const items = [...meets]
    .sort((left, right) => right.meetDate.localeCompare(left.meetDate))
    .slice(0, FEED_SIZE)
    .flatMap((meet) => {
      const id = getEncodedMeetId(meet.meetId);
      if (!id) return [];
      const url = escapeXml(`${SITE_ORIGIN}/race/${id}`);
      const date = new Date(`${meet.meetDate}T00:00:00+09:00`);
      return [
        `<item><title>${escapeXml(formatMeetName(meet.meetName))}</title><link>${url}</link><guid>${url}</guid>` +
          `<description>${escapeXml(`${meet.meetDate}・${meet.series}・${meet.categories.length}カテゴリー`)}</description>` +
          `${Number.isNaN(date.getTime()) ? "" : `<pubDate>${date.toUTCString()}</pubDate>`}</item>`,
      ];
    });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>AJOCC ラップタイムビューア 新着大会</title><link>${SITE_ORIGIN}/</link><description>結果を掲載した大会のお知らせ</description><language>ja</language>${items.join("")}</channel></rss>`;
}
