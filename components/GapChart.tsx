"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MouseHandlerDataParam } from "recharts";
import type { RaceResult, Rider } from "@/lib/types";
import { buildGapSeries, buildLapMap, formatGapSec } from "@/lib/dataTransform";
import type { RiderSeriesStyle } from "@/lib/chartSeriesStyles";
import { isBackgroundStyle } from "@/lib/chartSeriesStyles";
import { SeriesMarkerDot } from "@/components/SeriesMarkerDot";
import {
  formatLapTooltipLabel,
  RoleAwareTooltip,
} from "@/components/RoleAwareTooltip";
import { resolveChartLapNumber } from "@/components/chartInteraction";

interface GapChartProps {
  race: RaceResult;
  baseRider: Rider;
  otherRiders: Rider[];
  seriesStyles: Record<string, RiderSeriesStyle>;
  riderNames: Record<string, string>;
  isCrowded: boolean;
  showContextDetails?: boolean;
  raceLapNumbers: readonly number[];
  activeLapNumber?: number | null;
  onLapHover?: (lapNumber: number) => void;
  onLapSelect?: (lapNumber: number) => void;
}

export function GapChart({
  race,
  baseRider,
  otherRiders,
  seriesStyles,
  riderNames,
  isCrowded,
  showContextDetails = false,
  raceLapNumbers,
  activeLapNumber = null,
  onLapHover,
  onLapSelect,
}: GapChartProps) {
  const data = buildGapSeries(
    race,
    baseRider.riderId,
    otherRiders.map((r) => r.riderId),
    raceLapNumbers,
  );
  const riderLapMaps = new Map(
    otherRiders.map((rider) => [rider.riderId, buildLapMap(rider)]),
  );
  const primaryStyle = seriesStyles[baseRider.riderId];
  const activeRaceLapNumber =
    activeLapNumber !== null && raceLapNumbers.includes(activeLapNumber)
      ? activeLapNumber
      : null;
  const handleMouseMove = (event: MouseHandlerDataParam) => {
    const lapNumber = resolveChartLapNumber(event, raceLapNumbers);
    if (lapNumber !== null) onLapHover?.(lapNumber);
  };
  const handleClick = (event: MouseHandlerDataParam) => {
    const lapNumber = resolveChartLapNumber(event, raceLapNumbers);
    if (lapNumber !== null) onLapSelect?.(lapNumber);
  };

  return (
    <div className="w-full">
    <div className="h-72 w-full sm:h-[22rem] lg:h-[30rem]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 8, right: 8, left: 0, bottom: 8 }}
          onMouseMove={handleMouseMove}
          onClick={handleClick}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
          <XAxis
            dataKey="lapNumber"
            tick={{ fontSize: 11 }}
            label={{
              value: "周回",
              position: "insideBottom",
              offset: -2,
              fontSize: 11,
            }}
          />
          <YAxis
            tick={{ fontSize: 11 }}
            width={44}
            tickFormatter={(v) => formatGapSec(v)}
          />
          <ReferenceLine
            y={0}
            stroke={primaryStyle.color}
            strokeOpacity={primaryStyle.opacity}
            strokeWidth={primaryStyle.strokeWidth}
            label={{
              value: `${primaryStyle.roleLabel}・${baseRider.name}（±0基準）`,
              position: "insideBottomLeft",
              fontSize: 11,
              fill: primaryStyle.color,
            }}
          />
          {activeRaceLapNumber !== null && (
            <ReferenceLine
              x={activeRaceLapNumber}
              stroke="#71717a"
              strokeDasharray="4 4"
              strokeOpacity={0.75}
            />
          )}
          <Tooltip
            content={(props) => (
              <RoleAwareTooltip
                {...props}
                seriesStyles={seriesStyles}
                riderNames={riderNames}
                riderLapMaps={riderLapMaps}
                showContextDetails={showContextDetails}
                formatLabel={formatLapTooltipLabel}
                formatValue={formatGapSec}
              />
            )}
            labelFormatter={(l) => `${l}周目`}
          />
          {otherRiders.map((rider) => {
            const style = seriesStyles[rider.riderId];
            if (isBackgroundStyle(style)) {
              return (
                <Line
                  key={rider.riderId}
                  type="linear"
                  dataKey={rider.riderId}
                  name={`${style.roleLabel}・${rider.name}`}
                  stroke={style.color}
                  strokeOpacity={style.opacity}
                  strokeWidth={style.strokeWidth}
                  dot={false}
                  activeDot={false}
                  isAnimationActive={false}
                  connectNulls={false}
                />
              );
            }
            const hasZeroGap = data.some(
              (point) => point[rider.riderId] === 0,
            );
            const lineOpacity = hasZeroGap
              ? Math.max(style.opacity, 0.9)
              : style.opacity;
            const lineWidth = hasZeroGap
              ? Math.max(style.strokeWidth, 2)
              : style.strokeWidth;
            return (
              <Line
                key={rider.riderId}
                type="linear"
                dataKey={rider.riderId}
                name={`${style.roleLabel}・${rider.name}`}
                stroke={style.color}
                strokeOpacity={lineOpacity}
                strokeWidth={lineWidth}
                strokeDasharray={style.strokeDasharray}
                dot={(props) => (
                  <SeriesMarkerDot
                    {...props}
                    marker={style.marker}
                    size={
                      hasZeroGap
                        ? 3.5
                        : style.role === "fixed"
                          ? 3
                          : isCrowded
                            ? 2
                            : 2.5
                    }
                  />
                )}
                activeDot={(props) => (
                  <SeriesMarkerDot
                    {...props}
                    marker={style.marker}
                    size={style.role === "context" && isCrowded ? 3 : 4}
                  />
                )}
                connectNulls={false}
              />
            );
          })}
        </LineChart>
      </ResponsiveContainer>
      </div>
      {isCrowded && (
        <p className="mt-1 text-center text-xs text-muted-foreground">
          全{otherRiders.length}名を表示中
        </p>
      )}
    </div>
  );
}
