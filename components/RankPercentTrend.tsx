"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { RiderHistoryRow } from "@/lib/riderHistory";

const COLOR = "var(--color-flag)";

/** 1シーズンなら月日、複数シーズンなら年月。 */
export function formatTrendDate(meetDate: string, spansSeasons: boolean): string {
  const [year, month, day] = meetDate.split("-");
  if (!year || !month || !day) return meetDate;
  return spansSeasons ? `${year.slice(2)}/${month}` : `${Number(month)}/${Number(day)}`;
}

/** 古い順の順位%。DNF と未取得は線をつながない。 */
export function RankPercentTrend({ rows }: { rows: readonly RiderHistoryRow[] }) {
  const data = [...rows].reverse().map((row, index) => ({ ...row, index }));
  const spansSeasons = new Set(rows.map(({ appearance }) => appearance.season)).size > 1;
  if (data.filter(({ rankPercent }) => rankPercent !== null).length < 2) {
    return <p className="text-sm text-muted-foreground">順位%の推移は、順位のあるレースが2つ以上あると表示します。</p>;
  }
  return (
    <figure className="min-w-0">
      <figcaption className="text-xs text-muted-foreground">
        上にあるほど上位です。カテゴリーが変わると相手も変わるため、単純には比べられません。
      </figcaption>
      <div className="mt-2 h-56 w-full" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="index"
              tickFormatter={(index: number) => data[index] ? formatTrendDate(data[index].appearance.meetDate, spansSeasons) : ""}
              tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
              tickLine={false}
              minTickGap={24}
            />
            <YAxis
              reversed
              domain={[0, 100]}
              ticks={[0, 25, 50, 75, 100]}
              interval={0}
              unit="%"
              width={42}
              tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              content={({ active, payload }) => {
                const row = payload?.[0]?.payload as RiderHistoryRow | undefined;
                if (!active || !row) return null;
                return (
                  <div className="max-w-60 rounded-md border border-border bg-card p-2 text-xs shadow-sm">
                    <p className="font-semibold text-ink">{row.appearance.meetName}</p>
                    <p className="text-muted-foreground">
                      {row.appearance.meetDate}・{row.appearance.categoryName}
                    </p>
                    <p className="font-mono tabular-nums">
                      {row.positionLabel} / {row.starters}名・{row.rankPercent}%
                    </p>
                  </div>
                );
              }}
            />
            <Line
              type="linear"
              dataKey="rankPercent"
              stroke={COLOR}
              strokeWidth={2}
              dot={data.length > 40 ? { r: 2, fill: COLOR, strokeWidth: 0 } : { r: 4, fill: COLOR, stroke: "var(--card)", strokeWidth: 2 }}
              activeDot={{ r: 6 }}
              connectNulls={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}
