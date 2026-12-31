import {
  countUnicodeCodePoints,
  createRiderDiscoverySources,
  normalizeRiderDiscoveryQuery,
  RIDER_DISCOVERY_MAX_RESULTS,
  RIDER_DISCOVERY_RESULT_LIMIT,
  scanRiderDiscoverySources,
  searchRiderDiscoveryIndexWithTotal,
  type RiderDiscoveryIndex,
  type RiderDiscoveryRaceLoader,
  type RiderDiscoveryResponse,
} from "../../../../lib/riderDiscovery";
import {
  fetchMeets,
  fetchRaceResult,
} from "../../../../lib/dataSource";
import { cacheIndex, getCachedIndex, loadGeneratedIndex } from "../../../../lib/riderIndexCache";

export { resetRiderDiscoveryCache } from "../../../../lib/riderIndexCache";

export const runtime = "nodejs";

function jsonResponse(body: unknown, status: number): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function parseResultLimit(value: string | null): number {
  const limit = Number(value ?? RIDER_DISCOVERY_RESULT_LIMIT);
  return Number.isSafeInteger(limit)
    ? Math.min(RIDER_DISCOVERY_MAX_RESULTS, Math.max(RIDER_DISCOVERY_RESULT_LIMIT, limit))
    : RIDER_DISCOVERY_RESULT_LIMIT;
}

function shortQueryResponse(): Response {
  return jsonResponse({ error: "query-too-short", retryable: false }, 400);
}

function unavailableResponse(): Response {
  return jsonResponse({ error: "source-unavailable", retryable: true }, 503);
}

function responseFromIndex(
  index: RiderDiscoveryIndex,
  query: string,
  limit: number,
): RiderDiscoveryResponse {
  return {
    status: "complete",
    query,
    ...searchRiderDiscoveryIndexWithTotal(index, query, limit),
    scannedSources: index.scannedSources ?? index.riders.length,
    failedSources: index.failedSources ?? 0,
    totalSources: index.totalSources ?? index.riders.length,
  };
}

const loadRace: RiderDiscoveryRaceLoader = (source, signal) =>
  fetchRaceResult(source.url, signal);

export async function GET(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const rawQuery = searchParams.get("q") ?? "";
  const limit = parseResultLimit(searchParams.get("limit"));
  const query = normalizeRiderDiscoveryQuery(rawQuery);
  if (countUnicodeCodePoints(query) < 2) return shortQueryResponse();

  const cached = getCachedIndex();
  if (cached) {
    return jsonResponse(
      {
        status: "complete",
        query,
        ...searchRiderDiscoveryIndexWithTotal(cached.index, query, limit),
        scannedSources: cached.scannedSources,
        failedSources: cached.failedSources,
        totalSources: cached.totalSources,
      } satisfies RiderDiscoveryResponse,
      200,
    );
  }

  try {
    try {
      const index = await loadGeneratedIndex(request.signal);
      cacheIndex(index);
      return jsonResponse(responseFromIndex(index, query, limit), 200);
    } catch (indexError) {
      // The additive index is a rollout optimization. A missing or malformed
      // artifact falls back to the existing bounded scan; it is never merged
      // with a potentially stale index.
      void indexError;
    }
    const meets = await fetchMeets(request.signal);
    const sources = createRiderDiscoverySources(meets);
    const scan = await scanRiderDiscoverySources(sources, loadRace, { signal: request.signal });

    if (scan.totalSources > 0 && scan.loadedSources === 0) {
      return unavailableResponse();
    }

    const complete =
      !scan.timedOut &&
      scan.failedSources === 0 &&
      scan.scannedSources === scan.totalSources;
    if (complete) {
      cacheIndex(scan.index, scan);
    }

    const response: RiderDiscoveryResponse = {
      status: complete ? "complete" : "partial",
      query,
      ...searchRiderDiscoveryIndexWithTotal(scan.index, query, limit),
      scannedSources: scan.scannedSources,
      failedSources: scan.failedSources,
      totalSources: scan.totalSources,
      ...(complete ? {} : { warning: "source-scan-incomplete" as const }),
    };
    return jsonResponse(response, 200);
  } catch {
    return unavailableResponse();
  }
}
