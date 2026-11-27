import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { initialRaceStateFromQuery } from "../lib/raceInitialState";

const viewerSource = readFileSync(
  new URL("../components/RaceViewer.tsx", import.meta.url),
  "utf8",
);

test("initialRaceStateFromQuery restores shared analysis keys and drops list context", () => {
  const state = initialRaceStateFromQuery(
    "category=29158&rider=A&tab=gap&lap=2&season=2026-27&series=関西",
  );
  assert.equal(state.category, "29158");
  assert.equal(state.rider, "A");
  assert.equal(state.tab, "gap");
  assert.equal(state.lap, 2);
  assert.equal(state.season, "");
  assert.equal(state.series, "");
  assert.deepEqual(state.unknownParams, []);
});

test("initialRaceStateFromQuery returns defaults for an empty query", () => {
  const state = initialRaceStateFromQuery("");
  assert.equal(state.category, "");
  assert.equal(state.rider, "");
  assert.equal(state.tab, "rank");
  assert.equal(state.lap, null);
});

test("RaceViewer keeps view state out of Next navigation", () => {
  assert.doesNotMatch(viewerSource, /router\.push\(/);
  assert.doesNotMatch(viewerSource, /router\.replace\(/);
  assert.equal(
    (viewerSource.match(/window\.history\.replaceState\(/g) ?? []).length,
    1,
  );
  assert.equal((viewerSource.match(/searchParams\.toString\(\)/g) ?? []).length, 1);
  assert.match(
    viewerSource,
    /useState<RaceUrlState>\(\(\) =>\s*initialRaceStateFromQuery\(searchParams\.toString\(\)\)/,
  );
});
