import assert from "node:assert/strict";
import test from "node:test";
import { isValidElement, type ReactElement } from "react";
import { Line, LineChart, YAxis } from "recharts";
import { LapTimeRankChart } from "../components/LapTimeRankChart";
import { buildRiderSeriesStyles } from "../lib/chartSeriesStyles";
import type { Rider } from "../lib/types";

type ChartDataElement = ReactElement<{
  data?: Array<{ lapNumber: number; [riderId: string]: number | undefined }>;
}>;

function findNestedElement(
  node: unknown,
  targetType: unknown,
): ChartDataElement | undefined {
  if (!isValidElement(node)) return undefined;
  if (node.type === targetType) return node as ChartDataElement;

  const children = (node.props as { children?: unknown }).children;
  for (const child of Array.isArray(children) ? children : [children]) {
    const match = findNestedElement(child, targetType);
    if (match) return match;
  }

  return undefined;
}

function findNestedElements(
  node: unknown,
  targetType: unknown,
): ReactElement[] {
  if (Array.isArray(node)) {
    return node.flatMap((child) => findNestedElements(child, targetType));
  }
  if (!isValidElement(node)) return [];
  const matches = node.type === targetType ? [node] : [];
  const children = (node.props as { children?: unknown }).children;
  return matches.concat(
    (Array.isArray(children) ? children : [children]).flatMap((child) =>
      findNestedElements(child, targetType),
    ),
  );
}

function rider(
  riderId: string,
  name: string,
  lapTimes: readonly number[],
): Rider {
  let cumulativeTimeSec = 0;
  return {
    riderId,
    name,
    finalPosition: 1,
    status: "finished",
    dataQuality: "ok",
    laps: lapTimes.map((lapTimeSec, index) => {
      cumulativeTimeSec += lapTimeSec;
      return {
        lapNumber: index + 1,
        lapTimeSec,
        cumulativeTimeSec,
        rankAtLap: index + 1,
      };
    }),
  };
}

function renderChart(riders: Rider[], rankingPopulation: Rider[] = riders) {
  return LapTimeRankChart({
    riders,
    rankingPopulation,
    seriesStyles: buildRiderSeriesStyles(riders, riders[0]?.riderId ?? "", []),
    riderNames: Object.fromEntries(
      riders.map((item) => [item.riderId, item.name]),
    ),
    isCrowded: false,
    raceLapNumbers: [1, 2, 3],
    activeLapNumber: 2,
  });
}

test("renders sparse per-lap rankings with a reversed step axis", () => {
  const riders = [
    rider("primary", "注目選手", [60, 68, 62]),
    rider("peer", "比較選手", [60, 65]),
  ];
  const chart = renderChart(riders);
  const lineChart = findNestedElement(chart, LineChart);
  const yAxis = findNestedElement(chart, YAxis);
  const lines = findNestedElements(chart, Line);

  assert.ok(lineChart);
  assert.deepEqual(lineChart.props.data, [
    { lapNumber: 1, primary: 1, peer: 1 },
    { lapNumber: 2, primary: 2, peer: 1 },
    { lapNumber: 3, primary: 1 },
  ]);
  assert.ok(yAxis);
  assert.equal((yAxis.props as { reversed?: boolean }).reversed, true);
  assert.equal(
    (yAxis.props as { allowDecimals?: boolean }).allowDecimals,
    false,
  );
  assert.equal(lines.length, 2);
  assert.equal((lines[0]?.props as { type?: string }).type, "stepAfter");
  assert.equal(
    (lines[0]?.props as { connectNulls?: boolean }).connectNulls,
    false,
  );
});

test("plots displayed riders at their per-lap rank within the full race field", () => {
  const fieldLeader = rider("field-leader", "レース先頭", [50, 60, 58]);
  const primary = rider("primary", "注目選手", [60, 68, 62]);
  const peer = rider("peer", "比較選手", [65, 65, 61]);
  const fieldTail = rider("field-tail", "レース後方", [70, 80, 75]);
  const chart = renderChart(
    [primary, peer],
    [fieldLeader, primary, peer, fieldTail],
  );
  const lineChart = findNestedElement(chart, LineChart);

  assert.ok(lineChart);
  assert.deepEqual(lineChart.props.data, [
    { lapNumber: 1, primary: 2, peer: 3 },
    { lapNumber: 2, primary: 3, peer: 2 },
    { lapNumber: 3, primary: 3, peer: 2 },
  ]);
});

test("shows an explicit empty state when the comparison group has no measured laps", () => {
  const chart = renderChart([
    rider("primary", "注目選手", [0, Number.NaN, -1]),
  ]);
  const markup = JSON.stringify(chart);

  assert.match(markup, /data-chart-empty-state/);
  assert.match(markup, /有効な実測ラップタイムがないため/);
});
