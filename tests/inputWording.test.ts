import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { getChartInteractionHint, getDetailToggleHint } from "../lib/inputWording";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("touch input gets tap wording, mouse input keeps click and hover wording", () => {
  assert.equal(
    getChartInteractionHint(true),
    "グラフの点をタップするか、周回セレクターで周回を固定すると、各選手の値を確認できます。",
  );
  assert.equal(
    getChartInteractionHint(false),
    "グラフの点をクリックするか、周回セレクターで周回を固定すると、各選手の値を確認できます。ホバーは一時表示です。",
  );
  assert.equal(getDetailToggleHint(true), "タップで詳細");
  assert.equal(getDetailToggleHint(false), "クリックで詳細");
});

test("coarse pointer detection is hydration safe", () => {
  const hook = read("hooks/useCoarsePointer.ts");
  assert.match(hook, /\(pointer: coarse\)/);
  assert.match(hook, /\(\) => false/);
});

test("chart components no longer hard-code click wording", () => {
  assert.doesNotMatch(read("components/ChartTabs.tsx"), /ホバーは一時表示です/);
  assert.doesNotMatch(read("components/ChartDetailPanel.tsx"), /クリックで詳細/);
});
