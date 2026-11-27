import assert from "node:assert/strict";
import test from "node:test";
import { buildRaceShareUrl } from "../lib/shareLink";
import { parseRaceUrlState } from "../lib/urlState";

test("buildRaceShareUrl omits state when includeView is false", () => {
  const s = parseRaceUrlState("category=29158&rider=KNS-000-2505&tab=gap");
  assert.equal(
    buildRaceShareUrl("https://x.test", "KNS-267-004", s, false),
    "https://x.test/race/KNS-267-004",
  );
});

test("buildRaceShareUrl omits state when state is null", () => {
  assert.equal(
    buildRaceShareUrl("https://x.test", "KNS-267-004", null, true),
    "https://x.test/race/KNS-267-004",
  );
});

test("buildRaceShareUrl includes analysis keys but not season/series", () => {
  const s = parseRaceUrlState(
    "season=2026-27&series=関西&category=29158&rider=KNS-000-2505&tab=gap",
  );
  const url = new URL(buildRaceShareUrl("https://x.test", "KNS-267-004", s, true));
  assert.equal(url.pathname, "/race/KNS-267-004");
  assert.equal(url.searchParams.get("tab"), "gap");
  assert.equal(url.searchParams.get("rider"), "KNS-000-2505");
  assert.equal(url.searchParams.get("category"), "29158");
  assert.equal(url.searchParams.has("season"), false);
  assert.equal(url.searchParams.has("series"), false);
});

test("buildRaceShareUrl adds no query when included state is empty", () => {
  assert.equal(
    buildRaceShareUrl("https://x.test", "KNS-267-004", parseRaceUrlState(""), true),
    "https://x.test/race/KNS-267-004",
  );
});
