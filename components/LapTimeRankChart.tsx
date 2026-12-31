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
import { getRankTicks } from "@/lib/rankTicks";
import type { Rider } from "@/lib/types";
import { buildLapTimeRankSeries } from "@/lib/dataTransform";
import type { RiderSeriesStyle } from "@/lib/chartSeriesStyles";
import { isBackgroundStyle } from "@/lib/chartSeriesStyles";
import { SeriesMarkerDot } from "@/components/SeriesMarkerDot";
import {
  formatLapTooltipLabel,
  RoleAwareTooltip,
} from "@/components/RoleAwareTooltip";
import { resolveChartLapNumber } from "@/components/chartInteraction";

interface LapTimeRankChartProps {
  riders: Rider[];
  rankingPopulation: Rider[];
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

export function LapTimeRankChart({
  riders,
  rankingPopulation,
  seriesStyles,
  riderNames,
  isCrowded,
  showContextDetails = false,
  raceLapNumbers,
  activeLapNumber = null,
  onLapHover,
  onLapSelect,
}: LapTimeRankChartProps) {
  const data = buildLapTimeRankSeries(
    riders,
    raceLapNumbers,
    rankingPopulation,
  );
  const ranks = data.flatMap((point) =>
    Object.entries(point)
      .filter(([key]) => key !== "lapNumber")
      .map(([, value]) => value)
      .filter((value): value is number => value !== undefined),
  );

  if (ranks.length === 0) {
    return (
      <p
        data-chart-empty-state="lap-rank"
        role="status"
        className="flex min-h-72 items-center justify-center rounded-md border border-dashed border-border px-4 text-center text-sm text-muted-foreground sm:min-h-[22rem] lg:min-h-[30rem]"
      >
        表示中の選手に有効な実測ラップタイムがないため、順位を表示できません。
      </p>
    );
  }

  const minRank = Math.min(...ranks);
  const maxRank = Math.max(...ranks);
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
            reversed
            domain={[rankAxisMin, rankAxisMax]}
            ticks={getRankTicks(rankAxisMin, rankAxisMax)}
            interval={0}
            allowDecimals={false}
            tick={{ fontSize: 11 }}
            width={38}
            tickFormatter={(value) => `${value}位`}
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
            labelFormatter={(label) => `${label}周目`}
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
