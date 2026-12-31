import assert from "node:assert/strict";
import test from "node:test";
import { getRaceFieldBreakdown } from "../lib/raceFieldBreakdown";
import { getRankTicks } from "../lib/rankTicks";
import { searchRiderDiscoveryIndexWithTotal, type RiderDiscoveryIndex } from "../lib/riderDiscovery";
import { getDiscoveryCoverageNote, getDiscoveryResultSummary } from "../lib/riderDiscoveryStatus";
import type { Rider } from "../lib/types";

test("rank ticks always include both ends and stay evenly readable", () => {
  assert.deepEqual(getRankTicks(1, 3), [1, 2, 3]);
  assert.deepEqual(getRankTicks(4, 8), [4, 5, 6, 7, 8]);
  assert.deepEqual(getRankTicks(1, 1), [1]);
  for (let max = 2; max <= 150; max += 1) {
    const ticks = getRankTicks(1, max);
    assert.equal(ticks[0], 1);
    assert.equal(ticks.at(-1), max);
    assert.ok(ticks.length <= 8);
    assert.ok(ticks.every((tick, i) => Number.isInteger(tick) && (i === 0 || tick > ticks[i - 1]!)));
  }
});

test("field breakdown accounts for every rider", () => {
  const rider = (status: Rider["status"], officialPositionLabel?: string): Rider => ({
    riderId: "x", name: "x", finalPosition: 1, status, dataQuality: "ok", laps: [],
    ...(officialPositionLabel ? { officialPositionLabel } : {}),
  });
  assert.equal(
    getRaceFieldBreakdown([
      rider("finished"), rider("annotated-rank", "15 (80%Out)"),
      rider("annotated-rank", "16 (80%Out)"), rider("annotated-rank", "17 (LapOut)"), rider("dnf"),
    ]),
    "完走1 / 80%Out 2 / LapOut 1 / DNF 1",
  );
  assert.equal(getRaceFieldBreakdown([rider("finished")]), "完走1 / DNF 0");
});

test("rider search reports how many riders matched beyond the limit", () => {
  const index: RiderDiscoveryIndex = {
    riders: Array.from({ length: 25 }, (_, i) => ({
      riderId: `R-${i}`, name: `山田 ${i}`, dataQuality: "ok" as const, totalAppearances: 1, appearances: [],
    })),
  };
  const found = searchRiderDiscoveryIndexWithTotal(index, "山田");
  assert.equal(found.results.length, 20);
  assert.equal(found.totalMatches, 25);
  assert.match(getDiscoveryResultSummary(20, 25), /25件中20件/);
  assert.equal(getDiscoveryResultSummary(3, 3), "検索完了: 3件");
});

test("rider search discloses results missing from the index", () => {
  assert.match(getDiscoveryCoverageNote(152, 9304)!, /9304件のリザルトのうち152件/);
  assert.equal(getDiscoveryCoverageNote(0, 9304), null);
});
