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

test("keeps each mobile lap as one horizontally scrollable table row", () => {
  const html = renderToStaticMarkup(
    createElement(LapDetailTable, {
      primaryRider: rider(),
      fixedRiders: [
        rider({ riderId: "fixed", name: "比較選手", finalPosition: 2 }),
      ],
    }),
  );

  assert.match(html, /class="overflow-x-auto(?:\s|[^"])*"/);
  assert.match(html, /role="columnheader"[^>]*>周回</);
  assert.match(html, /min-w-\[32rem\] grid-cols-\[var\(--lap-table-columns\)\]/);
  assert.doesNotMatch(html, /grid-cols-2/);
  assert.doesNotMatch(html, /col-span-2/);
  assert.match(html, /whitespace-nowrap text-right font-mono tabular-nums/);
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
  assert.doesNotMatch(html, /grid min-w-\[32rem\] grid-cols-\[var\(--lap-table-columns\)\][^>]*>\s*<div[^>]*>有効/);
});
