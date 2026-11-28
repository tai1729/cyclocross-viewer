import assert from "node:assert/strict";
import test from "node:test";
import {
  classifyResultsPresentation,
  getAnalysisPresentationOrder,
  getResultsDisclosureOpen,
} from "../lib/resultsPresentation";

test("mobile always uses the bottom tabs while Desktop keeps full and disclosure", () => {
  assert.equal(classifyResultsPresentation(false, false), "mobile-tabs");
  assert.equal(classifyResultsPresentation(false, true), "mobile-tabs");
  assert.equal(classifyResultsPresentation(true, false), "full");
  assert.equal(classifyResultsPresentation(true, true), "desktop-disclosure");
});

test("active Desktop uses a closed disclosure by default and honors user preference", () => {
  const presentation = classifyResultsPresentation(true, true);

  assert.equal(presentation, "desktop-disclosure");
  assert.equal(getResultsDisclosureOpen(presentation, false), false);
  assert.equal(getResultsDisclosureOpen(presentation, true), true);
  assert.equal(getResultsDisclosureOpen("mobile-tabs", true), false);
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
