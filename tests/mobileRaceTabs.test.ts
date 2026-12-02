import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  getInitialMobileRaceTab,
  MOBILE_RACE_TABS,
  mobileRaceTabPanelId,
} from "../lib/mobileRaceTabs";
import { MobileRaceTabBar } from "../components/MobileRaceTabBar";

test("mobile race page opens on the results tab without a rider in the URL", () => {
  assert.equal(getInitialMobileRaceTab(false), "results");
});

test("a shared link with a rider still opens on the graph tab", () => {
  assert.equal(getInitialMobileRaceTab(true), "graph");
});

test("mobile race tabs are 結果, まとめ, グラフ in that order", () => {
  assert.deepEqual(
    MOBILE_RACE_TABS.map((tab) => tab.label),
    ["結果", "まとめ", "グラフ"],
  );
  assert.equal(mobileRaceTabPanelId("graph"), "race-panel-graph");
});

test("tab bar marks only the active tab as selected and hides on desktop", () => {
  const html = renderToStaticMarkup(
    createElement(MobileRaceTabBar, { activeTab: "graph", onChange: () => {} }),
  );
  assert.equal(html.match(/aria-selected="true"/g)?.length, 1);
  assert.match(html, /aria-selected="true"[^>]*aria-controls="race-panel-graph"|aria-controls="race-panel-graph"[^>]*aria-selected="true"/);
  assert.match(html, /role="tablist"/);
  assert.match(html, /lg:hidden/);
});
