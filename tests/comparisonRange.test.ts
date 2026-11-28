import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { getComparisonRangeOptions, getOffBarModeLabel } from "../lib/comparisonRange";
import { ComparisonRangeBar } from "../components/ComparisonRangeBar";

test("range bar offers ±1 ±2 ±3 ±5 全員 指名 with the current mode pressed", () => {
  const options = getComparisonRangeOptions(2, 0);
  assert.deepEqual(options.map((option) => option.label), ["±1", "±2", "±3", "±5", "全員", "指名"]);
  assert.deepEqual(options.filter((option) => option.selected).map((option) => option.label), ["±2"]);
  assert.equal(options.find((option) => option.label === "指名")?.disabled, true);
});

test("off-bar modes from shared links highlight nothing and show their label", () => {
  assert.equal(getComparisonRangeOptions(4, 0).some((option) => option.selected), false);
  assert.equal(getOffBarModeLabel(4), "±4");
  assert.equal(getOffBarModeLabel(0), "±0");
  assert.equal(getOffBarModeLabel(2), null);
});

test("pinned is enabled once a rider is picked, and all is never disabled", () => {
  const pinned = getComparisonRangeOptions("pinned", 2).find((option) => option.label === "指名");
  assert.deepEqual([pinned?.selected, pinned?.disabled], [true, false]);
  assert.equal(getComparisonRangeOptions("all", 0).find((option) => option.label === "全員")?.disabled, false);
});

test("range bar renders a labelled group of pressed-state buttons", () => {
  const html = renderToStaticMarkup(
    createElement(ComparisonRangeBar, { mode: 2, displayedCount: 5, pinnedCount: 0, onChange: () => {} }),
  );
  assert.match(html, /role="group"/);
  assert.equal(html.match(/aria-pressed="true"/g)?.length, 1);
  assert.match(html, /現在5名/);
  assert.match(html, /結果表の『＋比較』で選べます/);
});

test("old comparison menus are gone", async () => {
  const { existsSync } = await import("node:fs");
  for (const file of ["MobileComparisonDisclosure", "ComparisonRiderPicker", "ComparisonAdjuster", "DesktopComparisonMenu"]) {
    assert.equal(existsSync(`components/${file}.tsx`), false, file);
  }
});
