import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ComparisonRangeBar } from "@/components/ComparisonRangeBar";
import { formatTrendDate } from "@/components/RankPercentTrend";

test("the trend axis shows month/day within a season and year/month across seasons", () => {
  assert.equal(formatTrendDate("2026-11-03", false), "11/3");
  assert.equal(formatTrendDate("2026-11-03", true), "26/11");
  assert.equal(formatTrendDate("unknown", false), "unknown");
});

test("the pinned hint appears only until a rider is pinned", () => {
  const render = (pinnedCount: number) =>
    renderToStaticMarkup(
      createElement(ComparisonRangeBar, { mode: 2, displayedCount: 5, pinnedCount, onChange: () => undefined }),
    );
  assert.match(render(0), /指名は結果表の「＋比較」から/);
  assert.doesNotMatch(render(1), /指名は結果表/);
});
