import type { MetadataRoute } from "next";
import { getRobotsMetadata } from "@/lib/seoMetadata";

export default function robots(): MetadataRoute.Robots {
  return getRobotsMetadata();
}
