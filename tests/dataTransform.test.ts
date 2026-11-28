import assert from "node:assert/strict";
import test from "node:test";
import {
  buildChartDetail,
  buildLapTimeRankSeries,
  buildLapDeltaRows,
  buildGapSeries,
  buildPaceDeltaSeries,
  createRaceAnalysis,
  getRiderById,
  getLapStatistics,
  getLapTimeChartPresentation,
  getLapTimeAnalysisLaps,
  getLapTimeRanksAtLap,
  getMaximumLapLoss,
  getRankPercent,
  getRaceLapNumbers,
  getRiderRankPercent,
  getRiderSummary,
  getRiderResult,
  getMeasuredLapRows,
  getValidCheckpoints,
  getValidTimedLaps,
} from "../lib/dataTransform";
import type { LapRecord, RaceResult, Rider } from "../lib/types";

function lap(
  lapNumber: number,
  lapTimeSec: number,
  cumulativeTimeSec: number,
  rankAtLap = 1,
): LapRecord {
  return { lapNumber, lapTimeSec, cumulativeTimeSec, rankAtLap };
}

function rider(
  riderId: string,
  finalPosition: number,
  laps: LapRecord[],
  status: Rider["status"] = "finished",
  dataQuality: Rider["dataQuality"] = "ok",
): Rider {
  return { riderId, name: riderId, finalPosition, status, laps, dataQuality };
}

function gapSeries(
  raceResult: RaceResult,
  baseRiderId: string,
  targetRiderIds: string[],
) {
  return buildGapSeries(
    raceResult,
    baseRiderId,
    targetRiderIds,
    getRaceLapNumbers(raceResult),
  );
}

function race(riders: Rider[], raceId = "test"): RaceResult {
  return {
    raceId,
    raceName: "test race",
    category: "ME1",
    updatedAt: "2026-09-03T00:00:00Z",
    riders,
  };
}

function riderFromLapTimes(
  riderId: string,
  finalPosition: number,
  lapTimes: number[],
): Rider {
  let cumulativeTimeSec = 0;
  return rider(
    riderId,
    finalPosition,
    lapTimes.map((lapTimeSec, index) => {
      cumulativeTimeSec += lapTimeSec;
      return lap(index + 1, lapTimeSec, cumulativeTimeSec, 7);
    }),
  );
}

function irregularRace(raceId = "28320"): RaceResult {
  return race(
    [
      rider("leader", 1, [
        lap(1, 320.2, 320.2, 1),
        lap(2, 291.6, 611.8, 2),
        lap(3, 301.9, 913.7, 3),
        lap(4, 304, 1217.7, 3),
        lap(5, 310, 1527.7, 3),
        lap(6, 315, 1842.7, 3),
        lap(7, 318, 2160.7, 3),
        lap(8, 320, 2480.7, 3),
      ]),
      rider("CCH-178-0055", 2, [
        lap(1, 643.8, 643.8, 7),
        lap(2, 297.9, 941.7, 7),
        lap(3, 307, 1248.7, 7),
        lap(4, 313.1, 1561.8, 7),
        lap(5, 322.1, 1883.9, 7),
        lap(6, 320, 2203.9, 7),
        lap(7, 320, 2523.9, 7),
      ]),
      rider("KNS-000-4686", 3, [
        lap(1, 332.2, 332.2, 2),
        lap(2, 5.2, 337.4, 1),
        lap(3, 304.2, 641.6, 1),
        lap(4, 308.7, 950.3, 1),
        lap(5, 320, 1270.3, 1),
        lap(6, 315, 1585.3, 1),
        lap(7, 318, 1903.3, 1),
        lap(8, 320, 2223.3, 1),
        lap(9, 320, 2543.3, 1),
      ]),
      riderFromLapTimes("rider-4", 4, [330, 320, 310, 315, 320, 320, 325, 330]),
      riderFromLapTimes("rider-5", 5, [345, 330, 310, 320, 320, 320, 325, 330]),
      riderFromLapTimes("rider-6", 6, [360, 340, 330, 315, 320, 320, 325, 330]),
      riderFromLapTimes("rider-7", 7, [370, 350, 340, 315, 320, 320, 325, 330]),
    ],
    raceId,
  );
}

test("measured rows and lap statistics use raw timed values and earliest ties", () => {
  const selected = rider("selected", 1, [
    lap(1, 61.4, 61.4, 4),
    lap(2, 60.2, 121.6, 3),
    lap(3, 60.2, 181.8, 2),
    lap(4, 62.8, 244.6, 1),
  ]);

  assert.deepEqual(getMeasuredLapRows(selected), [
    { lapNumber: 1, lapTimeSec: 61.4, cumulativeTimeSec: 61.4, rankAtLap: 4 },
    { lapNumber: 2, lapTimeSec: 60.2, cumulativeTimeSec: 121.6, rankAtLap: 3 },
    { lapNumber: 3, lapTimeSec: 60.2, cumulativeTimeSec: 181.8, rankAtLap: 2 },
    { lapNumber: 4, lapTimeSec: 62.8, cumulativeTimeSec: 244.6, rankAtLap: 1 },
  ]);
  assert.deepEqual(getLapStatistics(selected), {
    fastestLap: {
      lapNumber: 2,
      lapTimeSec: 60.2,
      cumulativeTimeSec: 121.6,
      rankAtLap: 3,
    },
    averageLapTimeSec: (61.4 + 60.2 + 60.2 + 62.8) / 4,
  });
});

test("automatic race analysis aligns only clear outlier riders across races", () => {
  const sourceRace = irregularRace();
  const originalSource = structuredClone(sourceRace);
  const { race: analysisRace, correctedRiderIds } =
    createRaceAnalysis(sourceRace);
  const second = getRiderById(analysisRace, "CCH-178-0055");
  const third = getRiderById(analysisRace, "KNS-000-4686");
  const leader = getRiderById(analysisRace, "leader");
  const unaffectedSource = getRiderById(sourceRace, "rider-4");
  const unaffectedAnalysis = getRiderById(analysisRace, "rider-4");

  assert.deepEqual(correctedRiderIds, ["CCH-178-0055", "KNS-000-4686"]);
  assert.deepEqual(
    second?.laps.map((item) => item.lapNumber),
    [2, 3, 4, 5, 6, 7, 8],
  );
  assert.deepEqual(
    third?.laps.map((item) => item.lapNumber),
    [1, 2, 3, 4, 5, 6, 7, 8],
  );
  assert.equal(
    third?.laps.some((item) => item.cumulativeTimeSec === 337.4),
    false,
  );
  assert.deepEqual(
    getLapTimeAnalysisLaps(second!).map((item) => item.lapNumber),
    [3, 4, 5, 6, 7, 8],
  );
  assert.deepEqual(
    getLapTimeAnalysisLaps(third!).map((item) => item.lapNumber),
    [3, 4, 5, 6, 7, 8],
  );
  assert.deepEqual(
    getLapTimeAnalysisLaps(leader!).map((item) => item.lapNumber),
    [1, 2, 3, 4, 5, 6, 7, 8],
  );
  assert.equal(getLapStatistics(second!).fastestLap?.lapNumber, 3);
  assert.equal(getLapStatistics(second!).fastestLap?.lapTimeSec, 297.9);
  assert.deepEqual(getRiderResult(sourceRace, second!.riderId), {
    kind: "lapped",
    position: 2,
    lapDeficit: 1,
    completedLapNumber: 7,
  });
  const secondResult = getRiderSummary(sourceRace, second!.riderId)?.result;
  assert.equal(secondResult?.kind, "finished");
  if (secondResult?.kind === "finished") {
    assert.ok(Math.abs(secondResult.gapToLeaderSec - 43.2) < 1e-6);
  }
  assert.deepEqual(
    unaffectedAnalysis?.laps.map(
      ({ lapNumber, lapTimeSec, cumulativeTimeSec }) => ({
        lapNumber,
        lapTimeSec,
        cumulativeTimeSec,
      }),
    ),
    unaffectedSource?.laps.map(
      ({ lapNumber, lapTimeSec, cumulativeTimeSec }) => ({
        lapNumber,
        lapTimeSec,
        cumulativeTimeSec,
      }),
    ),
  );
  assert.equal(second?.finalPosition, 2);
  assert.equal(third?.finalPosition, 3);
  assert.deepEqual(sourceRace, originalSource);

  const renamedRace = irregularRace("different-race");
  renamedRace.riders = renamedRace.riders.map((item, index) => ({
    ...item,
    riderId: `rider-${index + 1}`,
  }));
  assert.deepEqual(createRaceAnalysis(renamedRace).correctedRiderIds, [
    "rider-2",
    "rider-3",
  ]);
});

test("late-start checkpoint intervals do not skew the typical lap reference", () => {
  const cleanRiders = [
    riderFromLapTimes("clean-1", 1, [100, 100, 100, 100, 100]),
    riderFromLapTimes("clean-2", 3, [100, 100, 100, 100, 100]),
    riderFromLapTimes("clean-3", 4, [100, 100, 100, 100, 100]),
  ];
  const aggregate = rider("aggregate", 2, [
    lap(1, 200, 200, 2),
    lap(2, 100, 300, 2),
    lap(3, 100, 400, 2),
    lap(4, 100, 500, 2),
  ]);
  const lateStarters = Array.from({ length: 20 }, (_, index) =>
    rider(`late-${index + 1}`, index + 5, [lap(2, 1500, 200, index + 5)]),
  );
  const sourceRace = race([...cleanRiders, aggregate, ...lateStarters]);

  assert.deepEqual(getValidTimedLaps(lateStarters[0]!), []);
  const analysis = createRaceAnalysis(sourceRace);

  assert.deepEqual(analysis.correctedRiderIds, ["aggregate"]);
  assert.deepEqual(
    getRiderById(analysis.race, "aggregate")?.laps.map(
      (item) => item.lapNumber,
    ),
    [2, 3, 4, 5],
  );
});

test("aligned race analysis restores the leader rank and matching-lap gaps", () => {
  const sourceRace = irregularRace();
  const series = buildGapSeries(
    sourceRace,
    "leader",
    ["KNS-000-4686", "CCH-178-0055"],
    getRaceLapNumbers(sourceRace),
  );
  const lapTwo = series.find((point) => point.lapNumber === 2);
  const rankDetails = buildChartDetail(
    getRiderById(sourceRace, "leader")!,
    [
      getRiderById(sourceRace, "KNS-000-4686")!,
      getRiderById(sourceRace, "CCH-178-0055")!,
    ],
    2,
    "rank",
    sourceRace,
  );
  const gapDetails = buildChartDetail(
    getRiderById(sourceRace, "leader")!,
    [
      getRiderById(sourceRace, "KNS-000-4686")!,
      getRiderById(sourceRace, "CCH-178-0055")!,
    ],
    2,
    "gap",
    sourceRace,
  );
  const lapTwoDetails = buildChartDetail(
    getRiderById(sourceRace, "leader")!,
    [
      getRiderById(sourceRace, "KNS-000-4686")!,
      getRiderById(sourceRace, "CCH-178-0055")!,
    ],
    2,
    "lap",
    sourceRace,
  );

  assert.deepEqual(
    rankDetails.map((item) => [item.riderId, item.rankAtLap]),
    [
      ["KNS-000-4686", 2],
      ["CCH-178-0055", 3],
    ],
  );
  assert.ok(Math.abs((lapTwo?.["KNS-000-4686"] ?? 0) - 29.8) < 1e-6);
  assert.equal(lapTwo?.["CCH-178-0055"], 32);
  assert.deepEqual(
    getRiderById(createRaceAnalysis(sourceRace).race, "leader")?.laps.map(
      (checkpoint) => checkpoint.rankAtLap,
    ),
    Array(8).fill(1),
  );
  assert.deepEqual(
    gapDetails.map((item) => [item.riderId, item.rankAtLap]),
    [
      ["leader", 1],
      ["KNS-000-4686", 2],
      ["CCH-178-0055", 3],
    ],
  );
  assert.equal(gapDetails[0]?.value, 0);
  assert.ok(Math.abs((gapDetails[1]?.value ?? 0) - 29.8) < 1e-6);
  assert.equal(gapDetails[2]?.value, 32);
  assert.deepEqual(
    lapTwoDetails.map((item) => item.value),
    [null, null],
  );
  assert.deepEqual(
    buildChartDetail(
      getRiderById(sourceRace, "leader")!,
      [getRiderById(sourceRace, "CCH-178-0055")!],
      3,
      "lap",
      sourceRace,
    ),
    [{ riderId: "CCH-178-0055", value: 297.9, rankAtLap: 2 }],
  );
});

test("ambiguous outlier patterns stay unchanged and ordinary races are not re-ranked", () => {
  const ambiguousInitial = irregularRace();
  const second = getRiderById(ambiguousInitial, "CCH-178-0055")!;
  const cumulativeOffset = 256.2;
  second.laps = second.laps.map((checkpoint, index) => {
    if (index === 0)
      return { ...checkpoint, lapTimeSec: 900, cumulativeTimeSec: 900 };
    return {
      ...checkpoint,
      cumulativeTimeSec: checkpoint.cumulativeTimeSec + cumulativeOffset,
    };
  });
  assert.equal(
    createRaceAnalysis(ambiguousInitial).correctedRiderIds.includes(
      second.riderId,
    ),
    false,
  );

  const ambiguousDuplicate = irregularRace("another-race");
  const third = getRiderById(ambiguousDuplicate, "KNS-000-4686")!;
  third.laps = third.laps.map((checkpoint, index) =>
    index >= 3
      ? {
          ...checkpoint,
          cumulativeTimeSec: checkpoint.cumulativeTimeSec + cumulativeOffset,
        }
      : checkpoint,
  );
  assert.equal(
    createRaceAnalysis(ambiguousDuplicate).correctedRiderIds.includes(
      third.riderId,
    ),
    false,
  );

  const ordinaryRace = race([
    riderFromLapTimes("ordinary-leader", 1, [80, 81, 80]),
    riderFromLapTimes("ordinary-peer-a", 2, [82, 81, 82]),
    riderFromLapTimes("ordinary-peer-b", 3, [83, 82, 83]),
    riderFromLapTimes("ordinary-peer-c", 4, [84, 83, 84]),
  ]);
  const ordinaryAnalysis = createRaceAnalysis(ordinaryRace);

  assert.deepEqual(ordinaryAnalysis.correctedRiderIds, []);
  assert.equal(ordinaryAnalysis.race, ordinaryRace);
});

test("lap statistics explicitly report no valid timed laps", () => {
  const noTimedLaps = rider("no-timed-laps", 1, [
    lap(1, 0, 60),
    lap(2, 0, 120),
  ]);

  assert.deepEqual(getMeasuredLapRows(noTimedLaps), []);
  assert.deepEqual(getLapStatistics(noTimedLaps), {
    fastestLap: null,
    averageLapTimeSec: null,
  });
});

test("detects a race-wide inflated first lap for lap-chart presentation", () => {
  const riders = [1, 2, 3].map((position) =>
    rider(`long-${position}`, position, [
      lap(1, 120 + position, 120 + position),
      lap(2, 60 + position, 180 + position),
      lap(3, 62 + position, 242 + position),
      lap(4, 61 + position, 303 + position),
    ]),
  );

  assert.deepEqual(getLapTimeChartPresentation(race(riders)), {
    excludeFirstLap: true,
    firstLapToggleAvailable: true,
  });
});

function firstLapRace(firstLapSec: number) {
  return race(
    [1, 2, 3].map((position) =>
      rider(`r-${position}`, position, [
        lap(1, firstLapSec, firstLapSec),
        lap(2, 100, firstLapSec + 100),
        lap(3, 100, firstLapSec + 200),
        lap(4, 100, firstLapSec + 300),
      ]),
    ),
  );
}

test("hides lap 1 by default when it is 30% longer or shorter than later laps", () => {
  assert.equal(getLapTimeChartPresentation(firstLapRace(130)).excludeFirstLap, true);
  assert.equal(getLapTimeChartPresentation(firstLapRace(70)).excludeFirstLap, true);
  assert.equal(getLapTimeChartPresentation(firstLapRace(125)).excludeFirstLap, false);
  assert.equal(getLapTimeChartPresentation(firstLapRace(75)).excludeFirstLap, false);
  assert.equal(getLapTimeChartPresentation(firstLapRace(125)).firstLapToggleAvailable, true);
});

test("keeps normal and isolated first-lap values in the lap chart", () => {
  const normalRiders = [1, 2, 3].map((position) =>
    rider(`normal-${position}`, position, [
      lap(1, 64 + position, 64 + position),
      lap(2, 60 + position, 124 + position),
      lap(3, 62 + position, 186 + position),
      lap(4, 61 + position, 247 + position),
    ]),
  );
  const oneOutlier = [
    ...normalRiders,
    rider("outlier", 4, [
      lap(1, 120, 120),
      lap(2, 60, 180),
      lap(3, 62, 242),
      lap(4, 61, 303),
    ]),
  ];

  assert.deepEqual(getLapTimeChartPresentation(race(normalRiders)), {
    excludeFirstLap: false,
    firstLapToggleAvailable: true,
  });
  assert.deepEqual(getLapTimeChartPresentation(race(oneOutlier)), {
    excludeFirstLap: false,
    firstLapToggleAvailable: true,
  });
});

test("does not classify a race with too little comparable data", () => {
  const shortRace = race([
    rider("one", 1, [lap(1, 120, 120), lap(2, 60, 180)]),
    rider("two", 2, [lap(1, 121, 121), lap(2, 61, 182)]),
  ]);

  assert.deepEqual(getLapTimeChartPresentation(shortRace), {
    excludeFirstLap: false,
    firstLapToggleAvailable: true,
  });
  const lapOneOnly = race([rider("kid", 1, [lap(1, 120, 120)])]);
  assert.equal(getLapTimeChartPresentation(lapOneOnly).firstLapToggleAvailable, false);
});

test("lap deltas are sparse and preserve primary rows around missing fixed data", () => {
  const primary = rider("primary", 1, [
    lap(1, 60, 60),
    lap(2, 61, 121),
    lap(3, 62, 183),
  ]);
  const fixed = rider("fixed", 2, [lap(1, 63, 63)]);

  assert.deepEqual(buildLapDeltaRows(primary, [fixed]), [
    { lapNumber: 1, deltas: { fixed: 3 } },
    { lapNumber: 2, deltas: {} },
    { lapNumber: 3, deltas: {} },
  ]);
});

test("lap deltas and maximum-loss comparisons honor a normalized rider's early gaps", () => {
  const primary = rider("primary", 1, [
    lap(1, 700, 700),
    lap(2, 80, 780),
    lap(3, 100, 880),
    lap(4, 100, 980),
  ]);
  const target = rider("KNS-000-4686", 3, [
    lap(1, 0, 332.2),
    lap(2, 0, 641.6),
    lap(3, 90, 731.6),
    lap(4, 95, 826.6),
  ]);

  assert.deepEqual(buildLapDeltaRows(primary, [target]), [
    { lapNumber: 1, deltas: {} },
    { lapNumber: 2, deltas: {} },
    { lapNumber: 3, deltas: { [target.riderId]: -10 } },
    { lapNumber: 4, deltas: { [target.riderId]: -5 } },
  ]);
  assert.deepEqual(getMaximumLapLoss(primary, [target]), {
    fixedRiderId: target.riderId,
    lapNumber: 3,
    lossSec: 10,
  });
});

test("duplicate fixed laps invalidate only that rider's delta and loss candidates", () => {
  const primary = rider("primary", 1, [lap(1, 70, 70), lap(2, 70, 140)]);
  const duplicate = rider("duplicate", 2, [
    lap(1, 75, 75),
    lap(2, 60, 120),
    lap(2, 61, 121),
  ]);
  const valid = rider("valid", 3, [lap(1, 65, 65), lap(2, 65, 130)]);

  assert.deepEqual(buildLapDeltaRows(primary, [duplicate, valid]), [
    { lapNumber: 1, deltas: { duplicate: 5, valid: -5 } },
    { lapNumber: 2, deltas: { valid: -5 } },
  ]);
  assert.deepEqual(getMaximumLapLoss(primary, [duplicate, valid]), {
    fixedRiderId: "valid",
    lapNumber: 1,
    lossSec: 5,
  });
});

test("maximum loss uses positive raw values, earliest lap, then fixed-rider order", () => {
  const primary = rider("primary", 1, [
    lap(1, 70.4, 70.4),
    lap(2, 80.4, 150.8),
  ]);
  const firstFixed = rider("first", 2, [
    lap(1, 70.4, 70.4),
    lap(2, 75.4, 145.8),
  ]);
  const secondFixed = rider("second", 3, [
    lap(1, 65.4, 65.4),
    lap(2, 80.4, 145.8),
  ]);
  const thirdFixed = rider("third", 4, [lap(1, 65.4, 65.4)]);

  assert.deepEqual(
    getMaximumLapLoss(primary, [thirdFixed, secondFixed, firstFixed]),
    {
      fixedRiderId: "third",
      lapNumber: 1,
      lossSec: 5,
    },
  );
  assert.equal(
    getMaximumLapLoss(rider("primary", 1, [lap(1, 60, 60)]), [
      rider("faster", 2, [lap(1, 61, 61)]),
    ]),
    null,
  );
});

test("measured transforms retain valid DNF and lapped rows but omit invalid tails", () => {
  const dnf = rider(
    "dnf",
    4,
    [
      lap(1, 65, 65),
      lap(2, 0, 65),
      { ...lap(3, 64, 129), rankAtLap: Number.NaN },
    ],
    "dnf",
  );
  const lapped = rider("lapped", 3, [lap(1, 70, 70), lap(2, 71, 141)]);

  assert.deepEqual(getMeasuredLapRows(dnf), [
    { lapNumber: 1, lapTimeSec: 65, cumulativeTimeSec: 65, rankAtLap: 1 },
  ]);
  assert.deepEqual(
    getMeasuredLapRows(lapped).map((row) => row.lapNumber),
    [1, 2],
  );
  assert.equal(getMaximumLapLoss(dnf, [lapped]), null);
});

test("gapとpaceは配列位置ではなく同じlapNumberだけを比較する", () => {
  const base = rider("base", 1, [
    lap(1, 60, 60),
    lap(2, 62, 122),
    lap(3, 64, 186),
  ]);
  const target = rider("target", 2, [lap(2, 65, 130), lap(3, 66, 196)]);
  const data = race([base, target]);

  assert.deepEqual(gapSeries(data, "base", ["target"]), [
    { lapNumber: 1 },
    { lapNumber: 2, target: 8 },
    { lapNumber: 3, target: 10 },
  ]);
  assert.deepEqual(buildPaceDeltaSeries(data, "base", ["target"]), [
    { lapNumber: 1 },
    { lapNumber: 2 },
    { lapNumber: 3, target: 2 },
  ]);
});

test("中間欠損は補完せず、前後の有効な値だけを残す", () => {
  const base = rider("base", 1, [
    lap(1, 60, 60),
    lap(2, 60, 120),
    lap(3, 60, 180),
  ]);
  const target = rider("target", 2, [lap(1, 61, 61), lap(3, 63, 184)]);

  assert.deepEqual(gapSeries(race([base, target]), "base", ["target"]), [
    { lapNumber: 1, target: 1 },
    { lapNumber: 2 },
    { lapNumber: 3, target: 4 },
  ]);
});

test("2周目から始まる最初の記録はcheckpointには使い、lap/paceから除外する", () => {
  const base = rider("base", 1, [lap(2, 120, 120), lap(3, 60, 180)]);
  const target = rider("target", 2, [lap(2, 125, 125), lap(3, 62, 187)]);
  const data = race([base, target]);

  assert.deepEqual(
    getValidTimedLaps(base).map((item) => item.lapNumber),
    [3],
  );
  assert.deepEqual(gapSeries(data, "base", ["target"]), [
    { lapNumber: 2, target: 5 },
    { lapNumber: 3, target: 7 },
  ]);
  assert.deepEqual(buildPaceDeltaSeries(data, "base", ["target"]), [
    { lapNumber: 2 },
    { lapNumber: 3, target: 2 },
  ]);
});

test("DNFは内部finalPositionを結果順位として返さない", () => {
  const leader = rider("leader", 1, [lap(1, 60, 60), lap(2, 60, 120)]);
  const dnf = rider("dnf", 9, [lap(1, 65, 65, 3)], "dnf");
  const result = getRiderResult(race([leader, dnf]), "dnf");

  assert.deepEqual(result, {
    kind: "dnf",
    completedLapNumber: 1,
    finalCheckpointRank: 3,
    gapToLeaderAtCheckpointSec: 5,
  });
  assert.equal(result && "position" in result, false);
});

test("順位%はスタート人数を分母にして切り捨て、DNFを除外する", () => {
  assert.equal(getRankPercent(1, 69), 1);
  assert.equal(getRankPercent(23, 69), 33);
  assert.equal(getRankPercent(24, 69), 34);
  assert.equal(getRankPercent(66, 69), 95);
  assert.equal(getRankPercent(0, 69), null);
  assert.equal(getRankPercent(70, 69), null);

  const leader = rider("leader", 1, [lap(1, 60, 60)]);
  const annotated = rider("annotated", 2, [lap(1, 61, 61)], "annotated-rank");
  const dnf = rider("dnf", 3, [lap(1, 65, 65)], "dnf");
  const data = race([leader, annotated, dnf]);

  assert.equal(getRiderRankPercent(data, annotated), 66);
  assert.equal(getRiderRankPercent(data, dnf), null);
});

test("annotated-rank summary keeps the official label separate from measured result data", () => {
  const leader = rider("leader", 1, [lap(1, 60, 60, 1)]);
  const annotated = rider(
    "annotated",
    2,
    [lap(1, 61, 61, 2)],
    "annotated-rank",
  );
  annotated.officialPositionLabel = "2 LapOut";

  const summary = getRiderSummary(race([leader, annotated]), "annotated");
  assert.equal(summary?.officialPositionLabel, "2 LapOut");
  assert.equal(summary?.rankPercent, 100);
  assert.equal(summary?.result.kind, "finished");
  if (summary?.result.kind === "finished") {
    assert.equal(summary.result.position, 2);
    assert.equal(summary.result.gapToLeaderSec, 1);
  }
});

test("周回遅れのfinished riderは時間差ではなくlapDeficitを返す", () => {
  const leader = rider("leader", 1, [
    lap(1, 60, 60),
    lap(2, 60, 120),
    lap(3, 60, 180),
  ]);
  const lapped = rider("lapped", 4, [lap(1, 70, 70), lap(2, 70, 140)]);

  assert.deepEqual(getRiderResult(race([leader, lapped]), "lapped"), {
    kind: "lapped",
    position: 4,
    lapDeficit: 1,
    completedLapNumber: 2,
  });
});

test("不正周回、重複、0秒、空配列、dataQuality errorを安全に扱う", () => {
  const malformed = rider("malformed", 2, [
    { ...lap(1, 0, 60), lapNumber: undefined } as unknown as LapRecord,
    lap(1, 0, 60),
    lap(2, 60, 120),
    lap(2, 61, 121),
    lap(3, 62, 183),
  ]);
  const empty = rider("empty", 3, []);
  const broken = rider("broken", 4, [lap(1, 60, 60)], "finished", "error");
  const data = race([malformed, empty, broken]);

  assert.deepEqual(
    getValidCheckpoints(malformed).map((item) => item.lapNumber),
    [1, 3],
  );
  assert.deepEqual(getValidTimedLaps(malformed), []);
  assert.deepEqual(getRaceLapNumbers(data), [1, 3]);
  assert.deepEqual(getRiderResult(data, "empty"), {
    kind: "unavailable",
    reason: "no-checkpoints",
  });
  assert.deepEqual(getRiderResult(data, "broken"), {
    kind: "unavailable",
    reason: "data-quality",
  });
});

test("有効チェックポイントがない選手は分析対象にできない", () => {
  const invalidOnly = rider("invalid-only", 2, [
    { ...lap(0, 60, 60), lapNumber: 0 },
    { ...lap(1, 60, 60), rankAtLap: Number.NaN },
    lap(2, 60, 120),
    lap(2, 61, 121),
  ]);

  assert.deepEqual(getValidCheckpoints(invalidOnly), []);
  assert.deepEqual(getRiderResult(race([invalidOnly]), "invalid-only"), {
    kind: "unavailable",
    reason: "no-checkpoints",
  });
});

test("difference series preserve sign direction and the union lap axis", () => {
  const base = rider("base", 1, [
    lap(1, 60, 60),
    lap(2, 70, 130),
    lap(3, 60, 190),
    lap(4, 60, 250),
  ]);
  const target = rider("target", 2, [
    lap(1, 55, 55),
    lap(3, 65, 120),
    lap(4, 65, 185),
  ]);

  assert.deepEqual(gapSeries(race([base, target]), "base", ["target"]), [
    { lapNumber: 1, target: -5 },
    { lapNumber: 2 },
    { lapNumber: 3, target: -70 },
    { lapNumber: 4, target: -65 },
  ]);
  assert.deepEqual(
    buildPaceDeltaSeries(race([base, target]), "base", ["target"]),
    [
      { lapNumber: 1, target: -5 },
      { lapNumber: 2 },
      { lapNumber: 3 },
      { lapNumber: 4, target: 5 },
    ],
  );
});

test("a missing primary checkpoint suppresses all difference values at that lap", () => {
  const base = rider("base", 1, [
    lap(1, 60, 60),
    lap(3, 60, 120),
    lap(4, 60, 180),
  ]);
  const target = rider("target", 2, [
    lap(1, 65, 65),
    lap(2, 65, 130),
    lap(3, 65, 195),
    lap(4, 65, 260),
  ]);

  assert.deepEqual(gapSeries(race([base, target]), "base", ["target"]), [
    { lapNumber: 1, target: 5 },
    { lapNumber: 2 },
    { lapNumber: 3, target: 75 },
    { lapNumber: 4, target: 80 },
  ]);
  assert.deepEqual(
    buildPaceDeltaSeries(race([base, target]), "base", ["target"]),
    [
      { lapNumber: 1, target: 5 },
      { lapNumber: 2 },
      { lapNumber: 3 },
      { lapNumber: 4, target: 5 },
    ],
  );
});

test("duplicate checkpoints invalidate only that rider and lap", () => {
  const base = rider("base", 1, [
    lap(1, 60, 60),
    lap(2, 60, 120),
    lap(3, 60, 180),
  ]);
  const duplicate = rider("duplicate", 2, [
    lap(1, 65, 65),
    lap(2, 65, 130),
    lap(2, 66, 131),
    lap(3, 65, 196),
  ]);
  const peer = rider("peer", 3, [lap(2, 62, 122)]);

  assert.deepEqual(
    gapSeries(race([base, duplicate, peer]), "base", ["duplicate", "peer"]),
    [
      { lapNumber: 1, duplicate: 5 },
      { lapNumber: 2, peer: 2 },
      { lapNumber: 3, duplicate: 16 },
    ],
  );
  assert.deepEqual(
    buildPaceDeltaSeries(race([base, duplicate, peer]), "base", [
      "duplicate",
      "peer",
    ]),
    [{ lapNumber: 1, duplicate: 5 }, { lapNumber: 2 }, { lapNumber: 3 }],
  );
});

test("DNF and lapped riders contribute measured values only", () => {
  const base = rider("base", 1, [
    lap(1, 60, 60),
    lap(2, 60, 120),
    lap(3, 60, 180),
  ]);
  const dnf = rider("dnf", 4, [lap(1, 65, 65)], "dnf");
  const lapped = rider("lapped", 3, [lap(1, 70, 70), lap(2, 70, 140)]);

  assert.deepEqual(
    gapSeries(race([base, dnf, lapped]), "base", ["dnf", "lapped"]),
    [
      { lapNumber: 1, dnf: 5, lapped: 10 },
      { lapNumber: 2, lapped: 20 },
      { lapNumber: 3 },
    ],
  );
  assert.deepEqual(
    buildPaceDeltaSeries(race([base, dnf, lapped]), "base", ["dnf", "lapped"]),
    [
      { lapNumber: 1, dnf: 5, lapped: 10 },
      { lapNumber: 2, lapped: 10 },
      { lapNumber: 3 },
    ],
  );
});

test("chart detail returns ordered raw values for all metric kinds", () => {
  const primary = rider("primary", 1, [
    lap(1, 60.5, 60.5, 1),
    lap(2, 62.25, 122.75, 2),
    lap(3, 64, 186.75, 3),
  ]);
  const second = rider("second", 2, [
    lap(1, 61.5, 61.5, 2),
    lap(2, 60.25, 121.75, 1),
    lap(3, 65, 186.75, 2),
  ]);
  const first = rider("first", 3, [lap(1, 63, 63, 3), lap(2, 64, 127, 3)]);

  assert.deepEqual(buildChartDetail(primary, [second, first], 2, "rank"), [
    { riderId: "second", value: 1, rankAtLap: 1 },
    { riderId: "first", value: 3, rankAtLap: 3 },
  ]);
  assert.deepEqual(buildChartDetail(primary, [second, first], 2, "lap"), [
    { riderId: "second", value: 60.25, rankAtLap: 1 },
    { riderId: "first", value: 64, rankAtLap: 3 },
  ]);
  assert.deepEqual(buildChartDetail(primary, [second, first], 2, "lap-rank"), [
    { riderId: "second", value: 1, rankAtLap: null },
    { riderId: "first", value: 2, rankAtLap: null },
  ]);
  const fieldLeader = rider("field-leader", 0, [
    lap(1, 50, 50),
    lap(2, 59, 109),
  ]);
  assert.deepEqual(
    buildChartDetail(
      primary,
      [second, first],
      2,
      "lap-rank",
      race([primary, second, first, fieldLeader]),
    ),
    [
      { riderId: "second", value: 2, rankAtLap: null },
      { riderId: "first", value: 4, rankAtLap: null },
    ],
  );
  assert.deepEqual(buildChartDetail(primary, [second, first], 2, "gap"), [
    { riderId: "primary", value: 0, rankAtLap: 2 },
    { riderId: "second", value: -1, rankAtLap: 1 },
    { riderId: "first", value: 4.25, rankAtLap: 3 },
  ]);
  assert.deepEqual(buildChartDetail(primary, [second, first], 2, "pace"), [
    { riderId: "primary", value: 0, rankAtLap: 2 },
    { riderId: "second", value: -2, rankAtLap: 1 },
    { riderId: "first", value: 1.75, rankAtLap: 3 },
  ]);
});

test("lap-time ranks are per-lap, sparse, and share competition ranks on ties", () => {
  const fastest = rider("fastest", 1, [
    lap(1, 60, 60),
    lap(2, 60, 120),
    lap(3, 0, 120),
    lap(4, 70, 190),
  ]);
  const tied = rider("tied", 2, [
    lap(1, 60, 60),
    lap(2, 65, 125),
    lap(3, 61, 186),
  ]);
  const slower = rider("slower", 3, [lap(1, 70, 70), lap(2, 65, 135)]);

  assert.deepEqual(
    buildLapTimeRankSeries(
      [fastest, tied, slower],
      [1, 2, 3, 4, 5],
      [fastest, tied, slower],
    ),
    [
      { lapNumber: 1, fastest: 1, tied: 1, slower: 3 },
      { lapNumber: 2, fastest: 1, tied: 2, slower: 2 },
      { lapNumber: 3, tied: 1 },
      { lapNumber: 4, fastest: 1 },
      { lapNumber: 5 },
    ],
  );
  assert.deepEqual(
    [...getLapTimeRanksAtLap([fastest, tied, slower], 2).entries()],
    [
      ["fastest", 1],
      ["tied", 2],
      ["slower", 2],
    ],
  );
});

test("displayed lap-time ranks use the full race field without plotting other riders", () => {
  const fieldLeader = rider("field-leader", 1, [
    lap(1, 50, 50),
    lap(2, 50, 100),
  ]);
  const displayedPrimary = rider("primary", 2, [
    lap(1, 60, 60),
    lap(2, 68, 128),
  ]);
  const displayedPeer = rider("peer", 3, [lap(1, 65, 65), lap(2, 65, 130)]);
  const fieldTail = rider("field-tail", 4, [lap(1, 70, 70), lap(2, 80, 150)]);

  assert.deepEqual(
    buildLapTimeRankSeries(
      [displayedPrimary, displayedPeer],
      [1, 2],
      [fieldLeader, displayedPrimary, displayedPeer, fieldTail],
    ),
    [
      { lapNumber: 1, primary: 2, peer: 3 },
      { lapNumber: 2, primary: 3, peer: 2 },
    ],
  );
});

test("chart detail keeps missing values explicit and does not infer boundaries", () => {
  const primary = rider("primary", 1, [
    lap(1, 60, 60, 1),
    lap(2, 0, 120, 1),
    lap(3, 63, 183, 1),
  ]);
  const duplicate = rider("duplicate", 2, [
    lap(1, 65, 65, 2),
    lap(2, 66, 131, 2),
    lap(2, 67, 132, 2),
    lap(3, 68, 199, 2),
  ]);
  const dnf = rider("dnf", 4, [lap(1, 70, 70, 4)], "dnf");
  const lapped = rider("lapped", 3, [lap(1, 72, 72, 3)]);
  const invalid = rider("invalid", 5, [
    { ...lap(2, 66, 126, 5), rankAtLap: Number.NaN },
  ]);

  assert.deepEqual(
    buildChartDetail(primary, [duplicate, dnf, lapped, invalid], 2, "lap"),
    [
      { riderId: "duplicate", value: null, rankAtLap: null },
      { riderId: "dnf", value: null, rankAtLap: null },
      { riderId: "lapped", value: null, rankAtLap: null },
      { riderId: "invalid", value: null, rankAtLap: null },
    ],
  );
  assert.deepEqual(
    buildChartDetail(primary, [duplicate, dnf, lapped, invalid], 2, "gap"),
    [
      { riderId: "primary", value: 0, rankAtLap: 1 },
      { riderId: "duplicate", value: null, rankAtLap: null },
      { riderId: "dnf", value: null, rankAtLap: null },
      { riderId: "lapped", value: null, rankAtLap: null },
      { riderId: "invalid", value: null, rankAtLap: null },
    ],
  );

  const noBase = rider("no-base", 1, [lap(1, 0, 60, 1)]);
  assert.deepEqual(buildChartDetail(noBase, [dnf], 1, "pace"), [
    { riderId: "no-base", value: null, rankAtLap: null },
    { riderId: "dnf", value: null, rankAtLap: null },
  ]);
});
