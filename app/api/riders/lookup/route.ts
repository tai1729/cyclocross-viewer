import { getCachedIndex, cacheIndex, loadGeneratedIndex } from "../../../../lib/riderIndexCache";

export const runtime = "nodejs";

const MAX_IDS = 10;

/** 選手コードの完全一致で、索引にある出場記録を返す。 */
export async function GET(request: Request): Promise<Response> {
  const headers = { "Cache-Control": "no-store" };
  const ids = new Set(new URL(request.url).searchParams.getAll("id").filter(Boolean));
  if (ids.size === 0 || ids.size > MAX_IDS) {
    return Response.json({ error: "invalid-ids", retryable: false }, { status: 400, headers });
  }
  try {
    let index = getCachedIndex()?.index;
    if (!index) {
      index = await loadGeneratedIndex(request.signal);
      cacheIndex(index);
    }
    return Response.json({ riders: index.riders.filter(({ riderId }) => ids.has(riderId)) }, { headers });
  } catch {
    return Response.json({ error: "source-unavailable", retryable: true }, { status: 503, headers });
  }
}
