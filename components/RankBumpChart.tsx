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
import type { Rider } from "@/lib/types";
import { getRankTicks } from "@/lib/rankTicks";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { buildLapMap } from "@/lib/dataTransform";
import type { RiderSeriesStyle } from "@/lib/chartSeriesStyles";
import { isBackgroundStyle } from "@/lib/chartSeriesStyles";
import { SeriesMarkerDot } from "@/components/SeriesMarkerDot";
import {
  formatLapTooltipLabel,
  RoleAwareTooltip,
} from "@/components/RoleAwareTooltip";
import { resolveChartLapNumber } from "@/components/chartInteraction";

interface RankBumpChartProps {
  riders: Rider[];
  seriesStyles: Record<string, RiderSeriesStyle>;
  riderNames: Record<string, string>;
  isCrowded: boolean;
  showContextDetails?: boolean;
  /** レース全体の有効チェックポイントにある周回番号の和集合。 */
  raceLapNumbers: readonly number[];
  activeLapNumber?: number | null;
  onLapHover?: (lapNumber: number) => void;
  onLapSelect?: (lapNumber: number) => void;
}

export function RankBumpChart({
  riders,
  seriesStyles,
  riderNames,
  isCrowded,
  showContextDetails = false,
  raceLapNumbers,
  activeLapNumber = null,
  onLapHover,
  onLapSelect,
}: RankBumpChartProps) {
  const isWide = useMediaQuery("(min-width: 640px)");
  const showEndLabels = isWide && !isCrowded;
  const riderLapMaps = new Map(
    riders.map((rider) => [rider.riderId, buildLapMap(rider)]),
  );
  const data = raceLapNumbers.map((lapNumber) => {
    const point: Record<string, number> = { lapNumber };
    for (const rider of riders) {
      const lap = riderLapMaps.get(rider.riderId)?.get(lapNumber);
      if (lap) point[rider.riderId] = lap.rankAtLap;
    }
    return point;
  });

  const lastIndexByRider = new Map(
    riders.map((rider) => [
      rider.riderId,
      data.findLastIndex((point) => point[rider.riderId] !== undefined),
    ]),
  );

  const ranks = data.flatMap((point) =>
    Object.entries(point)
      .filter(([key]) => key !== "lapNumber")
      .map(([, value]) => value),
  );
  const minRank = ranks.length > 0 ? Math.min(...ranks) : 1;
  const maxRank = ranks.length > 0 ? Math.max(...ranks) : 1;
  const rankPadding = minRank === maxRank ? 1 : 0;
  const rankAxisMin = Math.max(1, minRank - rankPadding);
  const rankAxisMax = maxRank + rankPadding;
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
          margin={{ top: 8, right: showEndLabels ? 104 : 8, left: 0, bottom: 8 }}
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
            reversed
            domain={[rankAxisMin, rankAxisMax]}
            ticks={getRankTicks(rankAxisMin, rankAxisMax)}
            interval={0}
            allowDecimals={false}
            tick={{ fontSize: 11 }}
            width={38}
            tickFormatter={(v) => `${v}位`}
          />
          <Tooltip
            content={(props) => (
              <RoleAwareTooltip
                {...props}
                seriesStyles={seriesStyles}
                riderNames={riderNames}
                showContextDetails={showContextDetails}
                formatLabel={formatLapTooltipLabel}
                formatValue={(value) => `${value}位`}
              />
            )}
            labelFormatter={(l) => `${l}周目`}
          />
          {activeRaceLapNumber !== null && (
            <ReferenceLine
              x={activeRaceLapNumber}
              stroke="#71717a"
              strokeDasharray="4 4"
              strokeOpacity={0.75}
            />
          )}
          {riders.map((rider) => {
            const style = seriesStyles[rider.riderId];
            if (isBackgroundStyle(style)) {
              return (
                <Line
                  key={rider.riderId}
                  type="stepAfter"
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
            return (
              <Line
                key={rider.riderId}
                type="stepAfter"
                dataKey={rider.riderId}
                name={`${style.roleLabel}・${rider.name}`}
                stroke={style.color}
                strokeOpacity={style.opacity}
                strokeWidth={style.strokeWidth}
                strokeDasharray={style.strokeDasharray}
                dot={(props) => (
                  <SeriesMarkerDot
                    {...props}
                    marker={style.marker}
                    size={
                      style.role === "primary"
                        ? 4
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
                    size={
                      style.role === "primary"
                        ? 6
                        : style.role === "fixed"
                          ? 4
                          : isCrowded
                            ? 3
                            : 4
                    }
                  />
                )}
                connectNulls={false}
                label={
                  showEndLabels
                    ? (props: { x?: number | string; y?: number | string; index?: number }) =>
                        props.index === lastIndexByRider.get(rider.riderId) ? (
                          <text
                            x={Number(props.x) + 10}
                            y={Number(props.y) + 4}
                            fontSize={11}
                            fill="var(--foreground)"
                          >
                            {rider.name.length > 8 ? `${rider.name.slice(0, 7)}…` : rider.name}
                          </text>
                        ) : (
                          <g />
                        )
                    : undefined
                }
              />
            );
          })}
        </LineChart>
      </ResponsiveContainer>
      </div>
      {isCrowded && (
        <p className="mt-1 text-center text-xs text-muted-foreground">
          全{riders.length}名を表示中（遠い順位の選手は灰色の細い線）
        </p>
      )}
    </div>
  );
}
