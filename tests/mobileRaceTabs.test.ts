import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  INITIAL_MOBILE_RACE_TAB,
  MOBILE_RACE_TABS,
  mobileRaceTabPanelId,
} from "../lib/mobileRaceTabs";
import { MobileRaceTabBar } from "../components/MobileRaceTabBar";

test("mobile race page opens on the graph tab", () => {
  assert.equal(INITIAL_MOBILE_RACE_TAB, "graph");
});

test("mobile race tabs are 結果, グラフ, まとめ in that order", () => {
  assert.deepEqual(
    MOBILE_RACE_TABS.map((tab) => tab.label),
    ["結果", "グラフ", "まとめ"],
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
