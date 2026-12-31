import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { matchesRiderSearch } from "../components/RaceResultsTable";
import { RaceResultsTable } from "../components/RaceResultsTable";
import type { RaceResult, Rider } from "../lib/types";

function sample(overrides: Partial<Rider> = {}): Rider {
  return {
    riderId: "ABC-123",
    name: "山田 太郎",
    finalPosition: 1,
    status: "finished",
    dataQuality: "ok",
    laps: [],
    ...overrides,
  };
}

test("result-table rider filter matches normalized names and IDs without changing empty-query rows", () => {
  const rider = sample();

  assert.equal(matchesRiderSearch(rider, ""), true);
  assert.equal(matchesRiderSearch(rider, "  山田　太郎 "), true);
  assert.equal(matchesRiderSearch(rider, "abc-123"), true);
  assert.equal(matchesRiderSearch(rider, "別の選手"), false);
});

test("annotated rank shows its number as the rank and its note as the status", () => {
  const lap = {
    lapNumber: 1,
    lapTimeSec: 60,
    cumulativeTimeSec: 60,
    rankAtLap: 1,
  };
  const race: RaceResult = {
    raceId: "race-1",
    raceName: "Race",
    category: "Category",
    updatedAt: "2026-09-14",
    riders: [
      sample({ riderId: "leader", name: "Leader", finalPosition: 1, laps: [lap] }),
      sample({
        riderId: "annotated",
        name: "A Very Long Rider Name For Narrow Screens",
        finalPosition: 2,
        status: "annotated-rank",
        officialPositionLabel: "15 (LapOut)",
        laps: [{ ...lap, cumulativeTimeSec: 61, rankAtLap: 2 }],
      }),
    ],
  };
  const html = renderToStaticMarkup(
    createElement(RaceResultsTable, {
      race,
      selectedRiderId: null,
      onSelect: () => undefined,
    }),
  );

  assert.doesNotMatch(html, /15 \(LapOut\)/);
  assert.match(html, /<td[^>]*text-right[^>]*>15<\/td>/);
  assert.match(html, />LapOut</);
  assert.match(html, /w-\[2\.75rem\]/);
  // 名前は姓と名の間（空白）でだけ折り返す
  assert.match(html, /\[word-break:keep-all\][^>]*>A Very Long Rider Name/);
  assert.match(html, /w-\[3\.25rem\]/);
  assert.match(html, /w-\[3\.75rem\]/);
  assert.match(html, /A Very Long Rider Name For Narrow Screens/);
  assert.doesNotMatch(html, /truncate/);
  const annotatedNameIndex = html.indexOf("A Very Long Rider Name For Narrow Screens");
  const annotatedRowStart = html.lastIndexOf("<tr", annotatedNameIndex);
  const annotatedRowEnd = html.indexOf("</tr>", annotatedNameIndex);
  assert.ok(annotatedRowStart >= 0 && annotatedRowEnd > annotatedRowStart);
  const annotatedRow = html.slice(annotatedRowStart, annotatedRowEnd);
  assert.doesNotMatch(annotatedRow, />完走</);
  assert.doesNotMatch(annotatedRow, />DNF</);
});

test("result table shows source-style rank percentages and omits them for DNF", () => {
  const lap = {
    lapNumber: 1,
    lapTimeSec: 60,
    cumulativeTimeSec: 60,
    rankAtLap: 1,
  };
  const race: RaceResult = {
    raceId: "race-1",
    raceName: "Race",
    category: "Category",
    updatedAt: "2026-09-14",
    riders: [
      sample({ riderId: "leader", finalPosition: 1, laps: [lap] }),
      sample({ riderId: "second", finalPosition: 2, laps: [] }),
      sample({
        riderId: "cutoff",
        finalPosition: 3,
        status: "annotated-rank",
        officialPositionLabel: "3 (80%Out)",
        laps: [{ ...lap, cumulativeTimeSec: 61, rankAtLap: 2 }],
      }),
      sample({
        riderId: "dnf",
        name: "DNF Rider",
        finalPosition: 4,
        status: "dnf",
        laps: [],
      }),
    ],
  };
  const html = renderToStaticMarkup(
    createElement(RaceResultsTable, {
      race,
      selectedRiderId: null,
      onSelect: () => undefined,
    }),
  );

  assert.match(html, /<th[^>]*>\s*順位\s*<\/th>/);
  assert.match(html, /<th[^>]*>\s*順位%\s*<\/th>/);
  assert.match(html, /<th[^>]*text-right[^>]*>\s*順位\s*<\/th>/);
  assert.match(html, /<th[^>]*text-right[^>]*>\s*順位%\s*<\/th>/);
  assert.match(html, /<th[^>]*text-left[^>]*>\s*選手\s*<\/th>/);
  assert.match(html, /<th[^>]*text-right[^>]*>\s*結果\s*<\/th>/);
  assert.match(html, /<th[^>]*text-left[^>]*>\s*状態\s*<\/th>/);
  assert.match(html, /<td[^>]*text-right[^>]*>1<\/td>/);
  assert.match(html, />25%</);
  assert.match(html, />75%</);
  const cutoffIndex = html.indexOf(">80%Out<");
  const cutoffRow = html.slice(html.lastIndexOf("<tr", cutoffIndex), html.indexOf("</tr>", cutoffIndex));
  assert.match(cutoffRow, /<td[^>]*text-right[^>]*>3<\/td>/);
  assert.match(cutoffRow, />80%Out</);
  assert.doesNotMatch(cutoffRow, /3 \(80%Out\)/);
  const dnfNameIndex = html.indexOf("DNF Rider");
  const dnfRowStart = html.lastIndexOf("<tr", dnfNameIndex);
  const dnfRowEnd = html.indexOf("</tr>", dnfNameIndex);
  assert.ok(dnfRowStart >= 0 && dnfRowEnd > dnfRowStart);
  assert.doesNotMatch(html.slice(dnfRowStart, dnfRowEnd), /%/);
});

test("the whole result row is a tap target for selecting the rider", () => {
  const race: RaceResult = {
    raceId: "row-tap",
    raceName: "Race",
    category: "C1",
    updatedAt: "2026-11-28",
    riders: [
      {
        riderId: "a",
        name: "Rider A",
        finalPosition: 1,
        status: "finished",
        dataQuality: "ok",
        laps: [{ lapNumber: 1, lapTimeSec: 300, cumulativeTimeSec: 300, rankAtLap: 1 }],
      },
    ],
  };
  const html = renderToStaticMarkup(
    createElement(RaceResultsTable, {
      race,
      selectedRiderId: null,
      onSelect: () => {},
    }),
  );
  assert.match(html, /<tr[^>]*class="[^"]*\brelative\b/);
  assert.match(html, /<button[^>]*class="[^"]*after:absolute[^"]*after:inset-0/);
});

test("selected rider row has a flag band and compared riders carry a 前後 tag", () => {
  const lap = { lapNumber: 1, lapTimeSec: 300, cumulativeTimeSec: 300, rankAtLap: 1 };
  const race: RaceResult = {
    raceId: "marks",
    raceName: "Race",
    category: "C1",
    updatedAt: "2026-11-28",
    riders: [
      { riderId: "a", name: "Rider A", finalPosition: 1, status: "finished", dataQuality: "ok", laps: [lap] },
      { riderId: "b", name: "Rider B", finalPosition: 2, status: "finished", dataQuality: "ok", laps: [{ ...lap, lapTimeSec: 310, cumulativeTimeSec: 310, rankAtLap: 2 }] },
    ],
  };
  const html = renderToStaticMarkup(
    createElement(RaceResultsTable, {
      race,
      selectedRiderId: "a",
      comparisonRiderIds: ["a", "b"],
      onSelect: () => {},
      density: "compact",
    }),
  );
  const rows = html.split("<tr").slice(2);
  assert.match(rows[0], /bg-flag-soft/);
  assert.match(rows[0], /inset_3px_0_0/);
  assert.doesNotMatch(rows[0], />前後</);
  assert.match(rows[1], />前後</);
  assert.doesNotMatch(rows[1], /bg-flag-soft/);
});

test("compact results table keeps the narrow column widths so names have room", () => {
  const race: RaceResult = {
    raceId: "compact",
    raceName: "Race",
    category: "C1",
    updatedAt: "2026-11-28",
    riders: [
      { riderId: "a", name: "Rider A", finalPosition: 1, status: "finished", dataQuality: "ok", laps: [] },
    ],
  };
  const html = renderToStaticMarkup(
    createElement(RaceResultsTable, {
      race,
      selectedRiderId: null,
      onSelect: () => {},
      density: "compact",
    }),
  );
  const colgroup = html.match(/<colgroup>.*?<\/colgroup>/)?.[0] ?? "";
  assert.doesNotMatch(colgroup, /sm:w-/);
});

test("default (mobile) results table keeps its existing selected style without compare tags", () => {
  const lap = { lapNumber: 1, lapTimeSec: 300, cumulativeTimeSec: 300, rankAtLap: 1 };
  const race: RaceResult = {
    raceId: "default-marks",
    raceName: "Race",
    category: "C1",
    updatedAt: "2026-11-28",
    riders: [
      { riderId: "a", name: "Rider A", finalPosition: 1, status: "finished", dataQuality: "ok", laps: [lap] },
      { riderId: "b", name: "Rider B", finalPosition: 2, status: "finished", dataQuality: "ok", laps: [{ ...lap, rankAtLap: 2, cumulativeTimeSec: 310, lapTimeSec: 310 }] },
    ],
  };
  const html = renderToStaticMarkup(
    createElement(RaceResultsTable, {
      race,
      selectedRiderId: "a",
      comparisonRiderIds: ["a", "b"],
      onSelect: () => {},
    }),
  );
  assert.match(html, /bg-accent\/70/);
  assert.doesNotMatch(html, /bg-flag-soft|>前後</);
});
