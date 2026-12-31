"use client";

import { useMemo } from "react";
import { Disclosure } from "@/components/Disclosure";
import { Button } from "@/components/ui/button";
import { formatSecToClock } from "@/lib/dataTransform";
import { downloadBlob } from "@/lib/download";
import { buildLapTable, buildLapTableCsv, getLapTablePosition } from "@/lib/lapTable";
import type { RaceResult } from "@/lib/types";
import { cn } from "@/lib/utils";

interface AllLapsTableProps {
  race: RaceResult;
  selectedRiderId: string | null;
}

export function AllLapsTable({ race, selectedRiderId }: AllLapsTableProps) {
  const table = useMemo(() => buildLapTable(race), [race]);
  if (table.lapNumbers.length === 0) return null;

  return (
    <Disclosure
      data-all-laps
      summary={<span>全員のラップ表・{race.riders.length}名</span>}
      contentClassName="flex min-w-0 flex-col gap-2 p-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          <span className="font-bold text-foreground">★</span> は各選手の最速ラップ、— は未計測です。
        </p>
        <Button
          type="button"
          variant="outline"
          className="min-h-11"
          onClick={() =>
            downloadBlob(
              new Blob([buildLapTableCsv(table)], { type: "text/csv;charset=utf-8" }),
              `${race.raceName}_${race.category}_ラップ.csv`,
            )
          }
        >
          CSVで保存
        </Button>
      </div>
      <div
        role="region"
        aria-label={`${race.category}の全員のラップ表`}
        tabIndex={0}
        className="max-h-[70dvh] min-w-0 overflow-auto rounded-md border border-border outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <table className="border-separate border-spacing-0 text-xs">
          <thead>
            <tr>
              <th scope="col" className="sticky top-0 left-0 z-20 border-b border-border bg-muted px-2 py-2 text-left">
                選手
              </th>
              {table.lapNumbers.map((lap) => (
                <th key={lap} scope="col" className="sticky top-0 z-10 border-b border-border bg-muted px-2 py-2 text-right whitespace-nowrap">
                  {lap}周目
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map(({ rider, lapTimes, fastestLapNumber }) => {
              const selected = rider.riderId === selectedRiderId;
              return (
                <tr key={rider.riderId} aria-current={selected ? "true" : undefined}>
                  <th
                    scope="row"
                    className={cn(
                      "sticky left-0 z-10 max-w-32 border-b border-border px-2 py-1.5 text-left font-medium break-words",
                      selected ? "bg-flag-soft font-bold" : "bg-card",
                    )}
                  >
                    <span className="mr-1 font-mono text-muted-foreground tabular-nums">
                      {getLapTablePosition(rider)}
                    </span>
                    {rider.name}
                  </th>
                  {lapTimes.map((time, index) => {
                    const fastest = table.lapNumbers[index] === fastestLapNumber;
                    return (
                      <td
                        key={table.lapNumbers[index]}
                        className={cn(
                          "border-b border-border px-2 py-1.5 text-right font-mono whitespace-nowrap tabular-nums",
                          selected && "bg-flag-soft",
                          fastest && "font-bold",
                        )}
                      >
                        {fastest ? <span title="最速ラップ">★</span> : null}
                        {time === null ? "—" : formatSecToClock(time)}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Disclosure>
  );
}
