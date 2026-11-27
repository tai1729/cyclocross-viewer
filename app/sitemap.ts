import type { MetadataRoute } from "next";
import { fetchMeets } from "@/lib/dataSource";
import { getSitemapEntries } from "@/lib/seoMetadata";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const meets = await fetchMeets();
  return getSitemapEntries(meets);
}
