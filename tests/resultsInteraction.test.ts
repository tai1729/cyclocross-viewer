import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  getResultsSelectionNavigationDecision,
  getSupportingDisclosureLifecycleDecision,
} from "../lib/resultsInteraction";

test("pending Results navigation is consumable only after the URL changes to its target", () => {
  assert.deepEqual(
    getResultsSelectionNavigationDecision({
      pendingRiderId: "rider-2",
      currentUrlRiderId: "rider-1",
      queryChanged: false,
      isPopstate: false,
    }),
    { canConsumePending: false, shouldClearPending: false },
  );
  assert.deepEqual(
    getResultsSelectionNavigationDecision({
      pendingRiderId: "rider-2",
      currentUrlRiderId: "rider-2",
      queryChanged: true,
      isPopstate: false,
    }),
    { canConsumePending: true, shouldClearPending: false },
  );
});

test("a different URL or popstate clears stale Results navigation", () => {
  assert.deepEqual(
    getResultsSelectionNavigationDecision({
      pendingRiderId: "rider-2",
      currentUrlRiderId: "rider-3",
      queryChanged: true,
      isPopstate: false,
    }),
    { canConsumePending: false, shouldClearPending: true },
  );
  assert.deepEqual(
    getResultsSelectionNavigationDecision({
      pendingRiderId: "rider-2",
      currentUrlRiderId: "rider-1",
      queryChanged: false,
      isPopstate: true,
    }),
    { canConsumePending: false, shouldClearPending: true },
  );
});

test("supporting disclosures reset for lifecycle boundaries and preserve same-workspace changes", () => {
  const sameWorkspace = {
    isLoading: false,
    hasError: false,
    hasRace: true,
    isAnalyzing: true,
    wasAnalyzing: true,
  };

  assert.equal(getSupportingDisclosureLifecycleDecision(sameWorkspace), "preserve");
  assert.equal(
    getSupportingDisclosureLifecycleDecision({ ...sameWorkspace, isLoading: true }),
    "reset",
  );
  assert.equal(
    getSupportingDisclosureLifecycleDecision({ ...sameWorkspace, hasError: true }),
    "reset",
  );
  assert.equal(
    getSupportingDisclosureLifecycleDecision({ ...sameWorkspace, hasRace: false }),
    "reset",
  );
  assert.equal(
    getSupportingDisclosureLifecycleDecision({ ...sameWorkspace, isAnalyzing: false }),
    "reset",
  );
  assert.equal(
    getSupportingDisclosureLifecycleDecision({ ...sameWorkspace, wasAnalyzing: false }),
    "reset",
  );
});

test("Desktop and Mobile Results share the selection handler without page scrolling", () => {
  const source = readFileSync(new URL("../components/RaceViewer.tsx", import.meta.url), "utf8");

  assert.match(source, /const resultsTable = \(/);
  assert.equal((source.match(/onSelect=\{selectRiderFromResults\}/g) ?? []).length, 1);
  assert.doesNotMatch(source, /desktopResultsOpen|mobileResultsOpen|scrollIntoView/);
});
