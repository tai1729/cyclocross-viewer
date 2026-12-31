import type { MetadataRoute } from "next";
import { fetchMeets } from "@/lib/dataSource";
import { getSitemapEntries } from "@/lib/seoMetadata";

// 大会は再デプロイなしで増える。ISR はアクセスが少ないと古い一覧を返し続けるため、毎回読む。
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const meets = await fetchMeets();
  return getSitemapEntries(meets);
}
