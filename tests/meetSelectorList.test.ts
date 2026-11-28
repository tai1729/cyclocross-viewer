import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MeetSelector } from "../components/MeetSelector";
import type { MeetEntry } from "../lib/types";

function meets(count: number): MeetEntry[] {
  return Array.from({ length: count }, (_, index) => {
    const day = String((index % 28) + 1).padStart(2, "0");
    return {
      meetId: `M-${index}`,
      season: "2026-27",
      meetDate: `2026-11-${day}`,
      series: "関西シクロクロス",
      meetName: `大会 ${index}`,
      categories: [{ raceId: `R-${index}`, name: "C1", order: 1 }],
    };
  });
}

function render(count: number) {
  return renderToStaticMarkup(
    createElement(MeetSelector, { meets: meets(count), siteMetadata: null }),
  );
}

test("home list shows the first 40 meets and offers the rest", () => {
  const html = render(45);
  assert.equal(html.match(/href="\/race\//g)?.length, 40);
  assert.match(html, /さらに表示（残り 5 件）/);
  assert.match(html.replace(/<[^>]+>/g, ""), /45 大会/);
  assert.match(html, />11\/28</);
});

test("home list hides the more button when everything fits", () => {
  const html = render(3);
  assert.equal(html.match(/href="\/race\//g)?.length, 3);
  assert.doesNotMatch(html, /さらに表示/);
});

test("home list keeps the empty message", () => {
  assert.match(render(0), /条件に一致する大会がありません。/);
});

test("paging resets per filter without setting state in an effect", () => {
  const source = readFileSync(new URL("../components/MeetSelector.tsx", import.meta.url), "utf8");
  assert.match(source, /syncHomePaging\(paging, filterKey\)/);
  assert.match(source, /if \(syncedPaging !== paging\) setPaging\(syncedPaging\)/);
  assert.doesNotMatch(source, /useEffect\([\s\S]{0,200}setPaging/);
});

test("home layout pins the filters on mobile and puts the side panel in a desktop column", () => {
  const html = renderToStaticMarkup(
    createElement(MeetSelector, {
      meets: meets(3),
      siteMetadata: null,
      sidePanel: createElement("div", { "data-test-side": true }, "SIDE"),
    }),
  );
  assert.match(html, /data-test-side/);
  assert.match(html, /lg:grid-cols-\[280px_minmax\(0,1fr\)\]/);
  assert.match(html, /data-home-filter-bar[^>]*class="[^"]*sticky top-0/);
  assert.match(html, /id="season-filter"/);
  assert.match(html, /id="series-filter"/);
  assert.match(html, /データ更新:/);
});
