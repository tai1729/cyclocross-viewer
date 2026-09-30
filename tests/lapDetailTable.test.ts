import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LapDetailTable } from "../components/LapDetailTable";
import type { Rider } from "../lib/types";

function rider(overrides: Partial<Rider> = {}): Rider {
  return {
    riderId: "primary",
    name: "注目選手",
    finalPosition: 1,
    status: "finished",
    dataQuality: "ok",
    laps: [
      {
        lapNumber: 1,
        lapTimeSec: 80,
        cumulativeTimeSec: 80,
        rankAtLap: 1,
      },
      {
        lapNumber: 2,
        lapTimeSec: 75,
        cumulativeTimeSec: 155,
        rankAtLap: 1,
      },
    ],
    ...overrides,
  };
}

test("keeps each mobile lap in one compact table row without horizontal scrolling", () => {
  const html = renderToStaticMarkup(
    createElement(LapDetailTable, {
      primaryRider: rider(),
      fixedRiders: [
        rider({ riderId: "fixed", name: "比較選手", finalPosition: 2 }),
      ],
    }),
  );

  assert.doesNotMatch(html, /overflow-x-auto/);
  assert.match(html, /role="columnheader"[^>]*>周回</);
  assert.match(
    html,
    /grid-cols-\[var\(--lap-table-mobile-columns\)\][^>]*.*sm:grid-cols-\[var\(--lap-table-columns\)\]/,
  );
  assert.match(html, /class="sm:hidden">ラップ<\/span>/);
  assert.match(html, /class="hidden sm:inline">ラップタイム<\/span>/);
  assert.doesNotMatch(html, /min-w-\[32rem\]/);
  assert.doesNotMatch(html, /grid-cols-2/);
  assert.doesNotMatch(html, /col-span-2/);
  assert.match(html, /whitespace-nowrap text-right font-mono text-xs tabular-nums/);
  assert.match(html, /text-\[10px\] tabular-nums sm:text-sm/);
});

test("keeps the empty lap state available without forcing the mobile table width", () => {
  const html = renderToStaticMarkup(
    createElement(LapDetailTable, {
      primaryRider: rider({ laps: [] }),
      fixedRiders: [],
    }),
  );

  assert.match(html, /有効な実測ラップがありません。/);
  assert.match(html, /col-span-full/);
  assert.doesNotMatch(html, /min-w-\[32rem\]/);
});
