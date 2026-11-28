import assert from "node:assert/strict";
import test from "node:test";
import {
  classifyResultsPresentation,
  getAnalysisPresentationOrder,
} from "../lib/resultsPresentation";

test("desktop uses two columns and mobile uses the bottom tabs", () => {
  assert.equal(classifyResultsPresentation(true), "desktop-columns");
  assert.equal(classifyResultsPresentation(false), "mobile-tabs");
});

test("analysis DOM order follows the mobile vertical and Desktop workspace contracts", () => {
  assert.deepEqual(getAnalysisPresentationOrder(false), {
    mainBeforeRail: false,
    chartTabsBeforeLapDetail: false,
  });
  assert.deepEqual(getAnalysisPresentationOrder(true), {
    mainBeforeRail: true,
    chartTabsBeforeLapDetail: true,
  });
});
