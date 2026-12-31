import { fetchMeets } from "@/lib/dataSource";
import { buildFeed } from "@/lib/feed";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  try {
    return new Response(buildFeed(await fetchMeets()), {
      headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=600" },
    });
  } catch {
    return new Response("feed unavailable", { status: 503 });
  }
}
