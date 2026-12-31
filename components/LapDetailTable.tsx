import type { CSSProperties } from "react";
import type { Rider } from "@/lib/types";
import {
  buildLapDeltaRows,
  formatGapSec,
  formatSecToClock,
  getMeasuredLapRows,
} from "@/lib/dataTransform";
import { getRaceAnalysisAdjustmentMessage } from "@/lib/supportingPresentation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface LapDetailTableProps {
  primaryRider: Rider;
  fixedRiders: Rider[];
  correctedRiderIds?: readonly string[];
}

export function LapDetailTable({
  primaryRider,
  fixedRiders,
  correctedRiderIds = [],
}: LapDetailTableProps) {
  const lapRows = getMeasuredLapRows(primaryRider);
  const deltaRows = buildLapDeltaRows(primaryRider, fixedRiders);
  const adjustmentMessage = getRaceAnalysisAdjustmentMessage(
    correctedRiderIds,
    [primaryRider, ...fixedRiders],
  );
  const fixedColumns = fixedRiders.length
    ? ` repeat(${fixedRiders.length}, minmax(10rem, 1fr))`
    : "";
  const mobileFixedColumns = fixedRiders.length
    ? ` repeat(${fixedRiders.length}, minmax(1.5rem, 1fr))`
    : "";
  const tableGridStyle = {
    "--lap-table-mobile-columns": `minmax(1.5rem, 0.8fr) minmax(2.25rem, 1.2fr) minmax(2.25rem, 1.2fr) minmax(1.5rem, 0.8fr)${mobileFixedColumns}`,
    "--lap-table-columns": `minmax(3.5rem, 0.7fr) repeat(3, minmax(6.5rem, 1fr))${fixedColumns}`,
  } as CSSProperties;

  return (
    <Card>
      <CardHeader>
        <CardTitle>ラップ詳細</CardTitle>
        <CardDescription>
          {primaryRider.name}の実測ラップです。ラップ差は正値が固定選手の遅れ、
          負値が固定選手の速さを表します。未計測は同じ周回の有効な記録がない状態です。
          {adjustmentMessage ? ` ${adjustmentMessage}` : ""}
        </CardDescription>
      </CardHeader>
      <CardContent className="px-0">
        <div className="w-full min-w-0">
          <div
            role="table"
            aria-label={`${primaryRider.name}のラップ詳細`}
            aria-colcount={4 + fixedRiders.length}
            aria-rowcount={lapRows.length + 1}
            className="w-full min-w-0 text-xs sm:text-sm"
          >
            <div role="rowgroup">
              <div
                role="row"
                style={tableGridStyle}
                className="grid grid-cols-[var(--lap-table-mobile-columns)] border-y border-border bg-muted/40 px-1 text-xs text-muted-foreground sm:grid-cols-[var(--lap-table-columns)] sm:px-3"
              >
                <div
                  role="columnheader"
                  className="min-w-0 px-1 py-2 font-medium sm:px-2"
                >
                  周回
                </div>
                <div
                  role="columnheader"
                  className="min-w-0 px-1 py-2 text-right font-medium sm:px-2"
                >
                  <span className="sm:hidden">ラップ</span>
                  <span className="hidden sm:inline">ラップタイム</span>
                </div>
                <div
                  role="columnheader"
                  className="min-w-0 px-1 py-2 text-right font-medium sm:px-2"
                >
                  累積
                </div>
                <div
                  role="columnheader"
                  className="min-w-0 px-1 py-2 text-right font-medium sm:px-2"
                >
                  順位
                </div>
                {fixedRiders.map((rider, index) => (
                  <div
                    key={rider.riderId}
                    role="columnheader"
                    title={`ラップ差: ${rider.name}`}
                    className="min-w-0 truncate px-1 py-2 text-right font-medium leading-tight sm:px-2"
                  >
                    <span className="sr-only sm:hidden">
                      ラップ差: {rider.name}
                    </span>
                    <span aria-hidden="true" className="sm:hidden">
                      差{index + 1}
                    </span>
                    <span aria-hidden="true" className="hidden sm:inline">
                      ラップ差: {rider.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div role="rowgroup">
              {lapRows.length === 0 ? (
                <div
                  role="row"
                  style={tableGridStyle}
                  className="grid grid-cols-[var(--lap-table-mobile-columns)] border-b border-border px-1 sm:grid-cols-[var(--lap-table-columns)] sm:px-3"
                >
                  <div
                    role="cell"
                    className="col-span-full px-1 py-8 text-center text-sm text-muted-foreground sm:px-2"
                  >
                    有効な実測ラップがありません。
                  </div>
                </div>
              ) : (
                lapRows.map((lap) => {
                  const deltaRow = deltaRows.find(
                    (candidate) => candidate.lapNumber === lap.lapNumber,
                  );

                  return (
                    <div
                      key={lap.lapNumber}
                      role="row"
                      style={tableGridStyle}
                      className="grid grid-cols-[var(--lap-table-mobile-columns)] border-b border-border px-1 last:border-b-0 sm:grid-cols-[var(--lap-table-columns)] sm:px-3"
                    >
                      <LapCell label="Lap" value={`#${lap.lapNumber}`} />
                      <LapCell
                        label="ラップタイム"
                        value={formatSecToClock(lap.lapTimeSec)}
                      />
                      <LapCell
                        label="累積"
                        value={formatSecToClock(lap.cumulativeTimeSec)}
                      />
                      <LapCell label="順位" value={String(lap.rankAtLap)} />
                      {fixedRiders.map((rider) => {
                        const delta = deltaRow?.deltas[rider.riderId];
                        const description =
                          delta === undefined
                            ? "未計測"
                            : delta > 0
                              ? "固定選手が遅い"
                              : delta < 0
                                ? "固定選手が速い"
                                : "同タイム";

                        return (
                          <div
                            key={rider.riderId}
                            role="cell"
                            aria-label={`${rider.name}のラップ差: ${delta === undefined ? "未計測" : `${formatGapSec(delta)}、${description}`}`}
                            className="flex min-w-0 items-baseline justify-end gap-1 overflow-hidden px-1 py-2 sm:gap-3 sm:px-2"
                          >
                            <span className="sr-only sm:hidden">
                              ラップ差: {rider.name}
                            </span>
                            {delta === undefined ? (
                              <span className="sr-only">未計測</span>
                            ) : (
                              <span className="block min-w-0 max-w-full truncate text-right font-mono text-[10px] tabular-nums sm:text-sm">
                                <span>{formatGapSec(delta)}</span>{" "}
                                <span className="hidden text-xs text-muted-foreground sm:inline">
                                  {description}
                                </span>
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function LapCell({ label, value }: { label: string; value: string }) {
  return (
    <div
      role="cell"
      className="flex min-w-0 items-baseline justify-end gap-1 overflow-hidden px-1 py-2 sm:gap-3 sm:px-2"
    >
      <span className="sr-only sm:hidden">{label}</span>
      <span className="block min-w-0 max-w-full truncate whitespace-nowrap text-right font-mono text-xs tabular-nums sm:text-sm">
        {value}
      </span>
    </div>
  );
}
