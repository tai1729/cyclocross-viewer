import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { getRiderSummary } from "../lib/dataTransform";
import {
  getRiderHeadlineStats,
  getRiderRankHeadline,
} from "../lib/riderHeadline";
import { RiderHeadlineCard } from "../components/RiderHeadlineCard";
import type { LapRecord, RaceResult, Rider } from "../lib/types";

function laps(lapTimes: number[], ranks: number[]): LapRecord[] {
  let cumulative = 0;
  return lapTimes.map((lapTimeSec, index) => {
    cumulative += lapTimeSec;
    return {
      lapNumber: index + 1,
      lapTimeSec,
      cumulativeTimeSec: cumulative,
      rankAtLap: ranks[index],
    };
  });
}

function rider(
  riderId: string,
  finalPosition: number,
  status: Rider["status"],
  riderLaps: LapRecord[],
  extra: Partial<Rider> = {},
): Rider {
  return {
    riderId,
    name: riderId,
    finalPosition,
    status,
    dataQuality: "ok",
    laps: riderLaps,
    ...extra,
  };
}

const race: RaceResult = {
  raceId: "headline",
  raceName: "Headline race",
  category: "C1",
  updatedAt: "2026-11-28",
  riders: [
    rider("leader", 1, "finished", laps([300, 300, 300], [1, 1, 1])),
    rider("second", 2, "finished", laps([372, 310, 330], [2, 2, 2])),
    rider("annotated", 3, "annotated-rank", laps([380, 320, 340], [3, 3, 3]), {
      officialPositionLabel: "3位(同着)",
    }),
    rider("lapped", 4, "finished", laps([420, 500], [4, 4])),
    rider("dnf", 5, "dnf", laps([450], [5])),
  ],
};

function headline(riderId: string) {
  const target = race.riders.find((r) => r.riderId === riderId)!;
  const summary = getRiderSummary(race, riderId);
  return {
    target,
    summary,
    rank: getRiderRankHeadline(summary, target),
    stats: getRiderHeadlineStats(summary, target),
  };
}

test("finished rider shows N人中 M位 with gap, fastest and average lap", () => {
  const { rank, stats } = headline("second");
  assert.deepEqual(rank, {
    kind: "ranked",
    total: 5,
    positionLabel: "2位",
    lapDeficit: null,
  });
  assert.equal(stats.length, 3);
  assert.equal(stats[0].label, "トップ差");
  assert.equal(stats[0].detail, "最終周");
  assert.equal(stats[1].label, "最速ラップ");
  assert.equal(stats[1].value, "5:10");
  assert.equal(stats[1].detail, "2周目");
  assert.equal(stats[2].label, "平均ラップ");
  assert.equal(stats[2].detail, "実測3周");
});

test("leader shows a dash for the gap to the top", () => {
  assert.equal(headline("leader").stats[0].value, "—");
});

test("lapped rider shows the lap deficit", () => {
  const { rank, stats } = headline("lapped");
  assert.equal(rank.kind, "ranked");
  if (rank.kind === "ranked") assert.equal(rank.lapDeficit, 1);
  assert.equal(stats[0].value, "-1周");
});

test("annotated official rank replaces the numeric position", () => {
  const { rank } = headline("annotated");
  assert.equal(rank.kind, "ranked");
  if (rank.kind === "ranked") assert.equal(rank.positionLabel, "3位(同着)");
});

test("DNF rider shows DNF without a numeric rank and the gap at retirement", () => {
  const { target, summary, rank, stats } = headline("dnf");
  assert.deepEqual(rank, { kind: "dnf" });
  assert.equal(stats[0].label, "離脱時点の差");
  const html = renderToStaticMarkup(
    createElement(RiderHeadlineCard, { rider: target, summary }),
  );
  assert.match(html, /DNF/);
  assert.doesNotMatch(html, /\d+人中/);
  assert.doesNotMatch(html, /5位/);
});

test("rider without measured laps shows dashes instead of estimates", () => {
  const empty = rider("empty", 6, "finished", []);
  const stats = getRiderHeadlineStats(null, empty);
  assert.deepEqual(getRiderRankHeadline(null, empty), { kind: "unavailable" });
  assert.deepEqual(
    stats.map((stat) => [stat.value, stat.detail]),
    [
      ["—", "記録なし"],
      ["—", "記録なし"],
      ["—", "記録なし"],
    ],
  );
});

test("headline card renders rank, stat labels and tabular numbers", () => {
  const { target, summary } = headline("second");
  const html = renderToStaticMarkup(
    createElement(RiderHeadlineCard, { rider: target, summary }),
  );
  const text = html.replace(/<[^>]+>/g, "");
  assert.match(text, /5人中/);
  assert.match(text, /2位/);
  assert.match(html, /トップ差/);
  assert.match(html, /tabular-nums/);
  assert.match(html, /grid-cols-3/);
});
