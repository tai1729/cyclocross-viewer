import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DesktopComparisonMenu } from "../components/DesktopComparisonMenu";
import type { Rider } from "../lib/types";

const rider = (riderId: string, finalPosition: number): Rider => ({
  riderId,
  name: riderId,
  finalPosition,
  status: "finished",
  dataQuality: "ok",
  laps: [],
});

test("desktop comparison menu summarizes the range and hosts the adjuster", () => {
  const riders = [rider("a", 1), rider("b", 2), rider("c", 3)];
  const html = renderToStaticMarkup(
    createElement(DesktopComparisonMenu, {
      mode: 2,
      displayedCount: 3,
      totalRiderCount: 3,
      pinnedCount: 0,
      riders,
      primaryRiderId: "a",
      pinnedRiderIds: [],
      closeKey: "a",
      onChange: () => {},
      onAdd: () => {},
      onRemove: () => {},
    }),
  );
  assert.match(html, /<details/);
  assert.match(html, /<summary[^>]*>[\s\S]*比較範囲[\s\S]*±2・現在3名[\s\S]*<\/summary>/);
  assert.match(html, /±0/);
});

test("desktop comparison menu closes on rider change, Escape and outside clicks", () => {
  const source = readFileSync(
    new URL("../components/DesktopComparisonMenu.tsx", import.meta.url),
    "utf8",
  );
  assert.match(source, /closeKey/);
  assert.match(source, /"Escape"/);
  assert.match(source, /pointerdown/);
});

test("ChartTabs renders an accessory beside the chart tabs", () => {
  const source = readFileSync(new URL("../components/ChartTabs.tsx", import.meta.url), "utf8");
  assert.match(source, /tabsAccessory\?: ReactNode/);
  assert.match(source, /\{tabsAccessory\}/);
  const viewer = readFileSync(new URL("../components/RaceViewer.tsx", import.meta.url), "utf8");
  assert.match(viewer, /tabsAccessory=\{\s*isDesktop/);
});

test("comparison dropdown is not clipped by the chart card and scrolls when tall", () => {
  const menu = readFileSync(new URL("../components/DesktopComparisonMenu.tsx", import.meta.url), "utf8");
  assert.match(menu, /max-h-\[/);
  assert.match(menu, /overflow-y-auto/);
  const tabs = readFileSync(new URL("../components/ChartTabs.tsx", import.meta.url), "utf8");
  assert.match(tabs, /<Card[^>]*overflow-visible/);
});
