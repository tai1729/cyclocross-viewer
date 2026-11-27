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
  assert.match(
    html,
    /whitespace-nowrap text-right font-mono text-xs tabular-nums/,
  );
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

test("shows only lap three onward for an automatically corrected rider", () => {
  const html = renderToStaticMarkup(
    createElement(LapDetailTable, {
      correctedRiderIds: ["CCH-178-0055"],
      primaryRider: rider({
        riderId: "CCH-178-0055",
        name: "麻生 裕也",
        laps: [
          {
            lapNumber: 1,
            lapTimeSec: 0,
            cumulativeTimeSec: 80,
            rankAtLap: 2,
          },
          {
            lapNumber: 2,
            lapTimeSec: 0,
            cumulativeTimeSec: 155,
            rankAtLap: 2,
          },
          {
            lapNumber: 3,
            lapTimeSec: 70,
            cumulativeTimeSec: 225,
            rankAtLap: 2,
          },
        ],
      }),
      fixedRiders: [],
    }),
  );

  assert.match(
    html,
    /明らかな周回記録の外れ値を自動補正しました（麻生 裕也）。順位・タイム差は補正後の周回番号で比較し、対象選手のラップタイム分析は3周目以降を使用しています/,
  );
  assert.match(html, /#3/);
  assert.match(html, /1:10/);
  assert.doesNotMatch(html, /#1|#2|1:20|1:15/);
});
