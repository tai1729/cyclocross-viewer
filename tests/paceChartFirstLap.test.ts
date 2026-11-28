import assert from "node:assert/strict";
import test from "node:test";
import { isValidElement, type ReactElement } from "react";
import { LineChart } from "recharts";
import { PaceChart } from "../components/PaceChart";
import { buildRiderSeriesStyles } from "../lib/chartSeriesStyles";
import type { RaceResult, Rider } from "../lib/types";

type DataElement = ReactElement<{ data?: Array<Record<string, number | undefined>> }>;

function findNested(node: unknown, target: unknown): DataElement | undefined {
  if (!isValidElement(node)) return undefined;
  if (node.type === target) return node as DataElement;
  const children = (node.props as { children?: unknown }).children;
  for (const child of Array.isArray(children) ? children : [children]) {
    const match = findNested(child, target);
    if (match) return match;
  }
  return undefined;
}

function rider(riderId: string, finalPosition: number, firstLapSec: number): Rider {
  return {
    riderId,
    name: riderId,
    finalPosition,
    status: "finished",
    dataQuality: "ok",
    laps: [
      { lapNumber: 1, lapTimeSec: firstLapSec, cumulativeTimeSec: firstLapSec, rankAtLap: finalPosition },
      { lapNumber: 2, lapTimeSec: 60 + finalPosition, cumulativeTimeSec: firstLapSec + 60 + finalPosition, rankAtLap: finalPosition },
    ],
  } as Rider;
}

function renderPace(excludeFirstLap: boolean) {
  const base = rider("base", 1, 120);
  const other = rider("other", 2, 125);
  const race = { raceId: "r", raceName: "m", category: "ME1", updatedAt: "", raceLapNumbers: [1, 2], riders: [base, other] } as RaceResult;
  return PaceChart({
    race,
    baseRider: base,
    otherRiders: [other],
    seriesStyles: buildRiderSeriesStyles([base, other], "base", []),
    riderNames: { base: "base", other: "other" },
    isCrowded: false,
    raceLapNumbers: [1, 2],
    excludeFirstLap,
  });
}

test("pace chart drops lap-1 values but keeps the lap on the axis when hidden", () => {
  const hidden = findNested(renderPace(true), LineChart)?.props.data;
  assert.deepEqual(hidden?.[0], { lapNumber: 1 });
  assert.equal(typeof hidden?.[1]?.other, "number");
  const shown = findNested(renderPace(false), LineChart)?.props.data;
  assert.equal(shown?.[0]?.other, 5);
});
