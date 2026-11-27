import assert from "node:assert/strict";
import test from "node:test";
import { isValidElement, type ReactElement } from "react";
import { LineChart } from "recharts";
import { LapTimeChart } from "../components/LapTimeChart";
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

function rider(
  riderId: string,
  name: string,
  finalPosition: number,
  firstLapSec: number,
): Rider {
  return {
    riderId,
    name,
    finalPosition,
    status: "finished",
    dataQuality: "ok",
    laps: [
      {
        lapNumber: 1,
        lapTimeSec: firstLapSec,
        cumulativeTimeSec: firstLapSec,
        rankAtLap: finalPosition,
      },
      {
        lapNumber: 2,
        lapTimeSec: 60,
        cumulativeTimeSec: firstLapSec + 60,
        rankAtLap: finalPosition,
      },
      {
        lapNumber: 3,
        lapTimeSec: 62,
        cumulativeTimeSec: firstLapSec + 122,
        rankAtLap: finalPosition,
      },
    ],
  };
}

function renderChart(excludeFirstLap: boolean) {
  const riders = [
    rider("primary", "注目選手", 1, 120),
    rider("fixed", "比較選手", 2, 121),
  ];

  return LapTimeChart({
    riders,
    seriesStyles: buildRiderSeriesStyles(riders, "primary", ["fixed"]),
    riderNames: { primary: "注目選手", fixed: "比較選手" },
    isCrowded: false,
    raceLapNumbers: [1, 2, 3],
    excludeFirstLap,
  });
}

test("removes only first-lap series values while preserving the official lap axis", () => {
  const chart = findNestedElement(renderChart(true), LineChart);
  assert.ok(chart, "LapTimeChart should render a nested Recharts LineChart");
  assert.deepEqual(chart.props.data, [
    { lapNumber: 1 },
    { lapNumber: 2, primary: 60, fixed: 60 },
    { lapNumber: 3, primary: 62, fixed: 62 },
  ]);
});

test("explains the first-lap display adjustment and keeps raw mode unchanged", () => {
  const adjustedMarkup = JSON.stringify(renderChart(true));
  const rawMarkup = JSON.stringify(renderChart(false));

  assert.match(adjustedMarkup, /1周目はスタート区間の影響が大きいため/);
  assert.doesNotMatch(rawMarkup, /1周目はスタート区間の影響が大きいため/);
});
