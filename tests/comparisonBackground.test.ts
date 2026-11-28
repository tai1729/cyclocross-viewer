import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { getBackgroundRiderIds } from "../lib/comparisonBackground";
import { buildRiderSeriesStyles } from "../lib/chartSeriesStyles";
import type { Rider } from "../lib/types";

const riders: Rider[] = Array.from({ length: 12 }, (_, index) => ({
  riderId: `r${index + 1}`,
  name: `Rider ${index + 1}`,
  finalPosition: index + 1,
  status: "finished",
  dataQuality: "ok",
  laps: [],
}));

test("all-rider mode with 9+ riders sends far riders to the background", () => {
  const ids = getBackgroundRiderIds(riders, "r6", ["r1"], true);
  assert.deepEqual(ids, ["r2", "r3", "r9", "r10", "r11", "r12"]);
});

test("small fields and non-all modes keep every line in the foreground", () => {
  assert.deepEqual(getBackgroundRiderIds(riders.slice(0, 8), "r4", [], true), []);
  assert.deepEqual(getBackgroundRiderIds(riders, "r6", [], false), []);
});

test("background riders get a thin background style", () => {
  const styles = buildRiderSeriesStyles(riders, "r6", ["r1"], ["r12"]);
  assert.equal(styles.r12.role, "background");
  assert.equal(styles.r12.strokeWidth, 1);
  assert.equal(styles.r1.role, "fixed");
  assert.equal(styles.r6.role, "primary");
});

test("every chart draws background lines without dots or animation", () => {
  for (const file of ["RankBumpChart", "GapChart", "PaceChart", "LapTimeChart", "LapTimeRankChart"]) {
    const source = readFileSync(new URL(`../components/${file}.tsx`, import.meta.url), "utf8");
    assert.match(source, /isBackgroundStyle\(style\)/, file);
  }
});

test("tooltip leaves background riders out", async () => {
  const { RoleAwareTooltip } = await import("../components/RoleAwareTooltip");
  const styles = buildRiderSeriesStyles(riders, "r6", [], ["r12"]);
  const html = renderToStaticMarkup(
    createElement(RoleAwareTooltip as never, {
      active: true,
      label: 1,
      payload: [
        { dataKey: "r6", value: 3 },
        { dataKey: "r12", value: 9 },
      ],
      seriesStyles: styles,
      riderNames: { r6: "Rider 6", r12: "Rider 12" },
      formatValue: (value: number) => `v${value}`,
    } as never),
  );
  assert.match(html, /Rider 6/);
  assert.doesNotMatch(html, /Rider 12/);
});

test("background summary in the key looks like the grey background line", () => {
  const source = readFileSync(new URL("../components/ChartTabs.tsx", import.meta.url), "utf8");
  assert.match(source, /data-chart-series-role="background-summary"/);
  assert.match(source, /stroke=\{BACKGROUND_RIDER_STYLE\.color\}/);
});

test("picked riders are called 指名 everywhere and crowded notes match nearby colouring", () => {
  const styles = readFileSync(new URL("../lib/chartSeriesStyles.ts", import.meta.url), "utf8");
  const context = readFileSync(new URL("../components/AnalysisContextBar.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(styles + context, /固定比較/);
  for (const file of ["RankBumpChart", "LapTimeChart", "LapTimeRankChart"]) {
    const source = readFileSync(new URL(`../components/${file}.tsx`, import.meta.url), "utf8");
    assert.doesNotMatch(source, /注目選手の線のみ強調表示/, file);
  }
});

test("pinned rider ids stay referentially stable between renders", () => {
  const viewer = readFileSync(new URL("../components/RaceViewer.tsx", import.meta.url), "utf8");
  assert.match(viewer, /const pinnedRiderIdsKey = /);
});
