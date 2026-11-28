import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DiscoveryResults, groupAppearancesBySeason } from "../components/RiderDiscovery";
import type { RiderDiscoveryResponse } from "../lib/riderDiscovery";

function response(count: number, appearanceCount = 2, totalAppearances = appearanceCount): RiderDiscoveryResponse {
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
      totalAppearances,
      appearances: Array.from({ length: appearanceCount }, (_, i) => i + 1).map((n) => ({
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

function seasonResponse(seasons: Array<[string, number]>, totalAppearances?: number): RiderDiscoveryResponse {
  const appearances = seasons.flatMap(([season, count]) =>
    Array.from({ length: count }, (_, index) => ({
      meetId: `M-${season}-${index}`,
      meetName: `大会 ${season}-${index}`,
      meetDate: `${season.slice(0, 4)}-12-${String(28 - index).padStart(2, "0")}`,
      season,
      series: "関西",
      raceId: `R-${season}-${index}`,
      categoryId: `C-${season}-${index}`,
      categoryName: "E1",
    })),
  );
  return {
    status: "complete",
    query: "山田",
    scannedSources: 1,
    failedSources: 0,
    totalSources: 1,
    results: [{
      riderId: "CCM-201-0001",
      name: "山田 太郎",
      dataQuality: "ok",
      totalAppearances: totalAppearances ?? appearances.length,
      appearances,
    }],
  } as RiderDiscoveryResponse;
}

test("groups appearances by season, newest season first", () => {
  const groups = groupAppearancesBySeason(seasonResponse([["2026-27", 2], ["2025-26", 3]]).results[0]!.appearances);
  assert.deepEqual(groups.map(({ season, appearances }) => [season, appearances.length]), [["2026-27", 2], ["2025-26", 3]]);
});

test("an opened rider lists only the latest season and offers the others by count", () => {
  const html = renderToStaticMarkup(
    createElement(DiscoveryResults, { response: seasonResponse([["2026-27", 3], ["2025-26", 12], ["2024-25", 2]]) }),
  );
  assert.equal(html.match(/href="\/race\//g)?.length, 3);
  assert.match(html, /2026-27（3件）/);
  assert.match(html, /2025-26（12件）/);
  assert.match(html, /2024-25（2件）/);
  assert.equal(html.match(/data-season-toggle="[^"]+" aria-expanded="false"/g)?.length, 2);
  assert.doesNotMatch(html, /さらに表示/);
});

test("a capped list says only the newest are listed", () => {
  const html = renderToStaticMarkup(createElement(DiscoveryResults, { response: seasonResponse([["2026-27", 5]], 230) }));
  assert.match(html, /新しい順に5件まで表示しています/);
});
