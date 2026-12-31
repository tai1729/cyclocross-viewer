import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { togglePinned } from "../lib/comparisonRange";
import { RaceResultsTable } from "../components/RaceResultsTable";
import type { RaceResult, Rider } from "../lib/types";

test("toggling a pick adds, removes, falls back to ±2 and respects the limit", () => {
  assert.deepEqual(togglePinned([], "a", 4), { fixed: ["a"], compare: "pinned" });
  assert.deepEqual(togglePinned(["a"], "a", 4), { fixed: [], compare: 2 });
  assert.deepEqual(togglePinned(["a", "b"], "a", 4), { fixed: ["b"], compare: "pinned" });
  assert.equal(togglePinned(["a", "b", "c", "d"], "e", 4), null);
});

const lap = { lapNumber: 1, lapTimeSec: 300, cumulativeTimeSec: 300, rankAtLap: 1 };
const riders: Rider[] = Array.from({ length: 6 }, (_, index) => ({
  riderId: `r${index + 1}`,
  name: `Rider ${index + 1}`,
  finalPosition: index + 1,
  status: "finished",
  dataQuality: "ok",
  laps: [{ ...lap, rankAtLap: index + 1, cumulativeTimeSec: 300 + index, lapTimeSec: 300 + index }],
}));
const race: RaceResult = { raceId: "pick", raceName: "R", category: "C1", updatedAt: "2026-11-28", riders };

function rows(pinned: string[]) {
  const html = renderToStaticMarkup(
    createElement(RaceResultsTable, {
      race,
      selectedRiderId: "r3",
      onSelect: () => {},
      pinnedRiderIds: pinned,
      onTogglePinned: () => {},
      maxPinned: 4,
    }),
  );
  return html.split("<tr").slice(2);
}

const text = (html: string) => html.replace(/<[^>]*>/g, "");

test("results rows offer ＋比較 except on the focus rider, and show picked riders", () => {
  const r = rows(["r1"]);
  assert.match(text(r[0]), /比較中 ✓/);
  assert.match(text(r[1]), /＋比較/);
  assert.doesNotMatch(text(r[2]), /＋比較|比較中/);
  assert.match(r[1], /<button[^>]*class="[^"]*relative z-10/);
});

test("picks stop at the limit with a visible reason", () => {
  const r = rows(["r1", "r2", "r4", "r5"]);
  assert.match(r[5], /上限4名/);
  assert.match(r[5], /<button[^>]*disabled/);
});

test("on the default (mobile) table the pick button sits at the right edge to keep rows short", () => {
  const html = renderToStaticMarkup(
    createElement(RaceResultsTable, {
      race,
      selectedRiderId: "r3",
      onSelect: () => {},
      pinnedRiderIds: [],
      onTogglePinned: () => {},
    }),
  );
  assert.match(html, /<th scope="row"[^>]*><div class="flex min-w-0 items-center/);
  const compact = renderToStaticMarkup(
    createElement(RaceResultsTable, {
      race,
      selectedRiderId: "r3",
      onSelect: () => {},
      pinnedRiderIds: [],
      onTogglePinned: () => {},
      density: "compact",
    }),
  );
  assert.match(compact, /<th scope="row"[^>]*><div class="flex min-w-0 items-center/);
});

test("riders that cannot be graphed get no ＋比較 button", () => {
  const html = renderToStaticMarkup(
    createElement(RaceResultsTable, {
      race,
      selectedRiderId: "r3",
      onSelect: () => {},
      pinnedRiderIds: [],
      onTogglePinned: () => {},
      pinnableRiderIds: ["r1", "r2", "r3"],
    }),
  );
  const r = html.split("<tr").slice(2);
  assert.match(text(r[0]), /＋比較/);
  assert.doesNotMatch(text(r[3]), /＋/);
});

test("comparison actions from the desktop results table keep focus there, and hover skips repeats", async () => {
  const { readFileSync } = await import("node:fs");
  const viewer = readFileSync("components/RaceViewer.tsx", "utf8");
  assert.match(viewer, /\(action === "rider" \|\| action === "comparison"\)/);
  assert.match(viewer, /hoverState\?\.lapNumber === lapNumber/);
  assert.match(viewer, /pinnableRiderIds=/);
});
