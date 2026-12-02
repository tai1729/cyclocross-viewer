import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

const source = readFileSync(
  new URL("../components/RaceViewer.tsx", import.meta.url),
  "utf8",
);

test("race viewer splits mobile into results, graph and summary tabs", () => {
  assert.match(
    source,
    /getInitialMobileRaceTab\(\s*urlViewState\.selfRiderId !== null,?\s*\)/,
  );
  assert.match(source, /<MobileRaceTabBar/);
  assert.match(source, /<RiderHeadlineCard/);
  assert.match(source, /role="tabpanel"/);
  assert.match(source, /has-mobile-race-tabbar/);
  assert.doesNotMatch(source, /mobile-disclosure|data-mobile-results-disclosure/);
});

test("mobile empty states offer a way back to the results tab", () => {
  assert.match(source, /結果から選手を選ぶ/);
  assert.match(source, /onRequestRiderChange=/);
});

test("the bottom tab bar is rendered only below the desktop breakpoint", () => {
  assert.match(source, /isDesktop \? null : \(\s*<MobileRaceTabBar/);
});

test("selecting a rider from mobile results opens the summary tab at the top", () => {
  const handler = source.slice(
    source.indexOf("function selectRiderFromResults"),
    source.indexOf("function", source.indexOf("function selectRiderFromResults") + 10),
  );
  assert.match(handler, /setMobileTab\("summary"\)/);
  assert.match(handler, /scrollTo\(\{ top: 0 \}\)/);
});

test("the mobile summary tab starts with the rider card", () => {
  const summaryContent = source.slice(
    source.indexOf("const mobileSummaryContent"),
    source.indexOf("const mobilePanel"),
  );
  const cardIndex = summaryContent.indexOf("<RiderHeadlineCard");
  assert.notEqual(cardIndex, -1);
  assert.ok(cardIndex < summaryContent.indexOf("{summaryCards}"));
});

test("mobile focus moves never target text inputs", () => {
  assert.match(source, /function focusCurrentAnalysisControl\(includeInputs: boolean\)/);
});

test("mobile panels render even when the category has no riders", () => {
  assert.match(source, /\{isDesktop \? null : mobilePanel\}/);
  assert.doesNotMatch(source, /!isDesktop && race\.riders\.length > 0 \? mobilePanel/);
});
