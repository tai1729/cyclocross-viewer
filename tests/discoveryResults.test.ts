import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DiscoveryResults } from "../components/RiderDiscovery";
import type { RiderDiscoveryResponse } from "../lib/riderDiscovery";

function response(count: number): RiderDiscoveryResponse {
  return {
    status: "complete",
    query: "山田",
    scannedSources: 1,
    failedSources: 0,
    totalSources: 1,
    results: Array.from({ length: count }, (_, index) => ({
      riderId: `CCM-201-00${index}`,
      name: `山田 ${index}`,
      dataQuality: "ok",
      totalAppearances: 2,
      appearances: [1, 2].map((n) => ({
        meetId: `M-${index}-${n}`,
        meetName: `大会 ${index}-${n}`,
        meetDate: "2026-11-23",
        season: "2026-27",
        series: "関西",
        raceId: `R-${index}-${n}`,
        categoryId: `C-${index}-${n}`,
        categoryName: "E1",
      })),
    })),
  } as RiderDiscoveryResponse;
}

test("several matches show riders collapsed, each opening its appearances", () => {
  const html = renderToStaticMarkup(createElement(DiscoveryResults, { response: response(3) }));
  assert.equal(html.match(/aria-expanded="false"/g)?.length, 3);
  assert.doesNotMatch(html, /href="\/race\//);
  assert.match(html, /2回の出場/);
});

test("a single match opens its appearances right away", () => {
  const html = renderToStaticMarkup(createElement(DiscoveryResults, { response: response(1) }));
  assert.match(html, /aria-expanded="true"/);
  assert.equal(html.match(/href="\/race\//g)?.length, 2);
});
