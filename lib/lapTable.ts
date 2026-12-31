import { formatSecToClock, getMeasuredLapRows, getRaceLapNumbers } from "@/lib/dataTransform";
import type { RaceResult, Rider } from "@/lib/types";

export interface LapTableRow {
  rider: Rider;
  /** 周回番号の並びに対応する単周タイム。未計測は null */
  lapTimes: (number | null)[];
  fastestLapNumber: number | null;
}

export interface LapTable {
  lapNumbers: number[];
  rows: LapTableRow[];
}

export function buildLapTable(race: RaceResult): LapTable {
  const lapNumbers = getRaceLapNumbers(race);
  const rows = [...race.riders]
    .sort((a, b) => a.finalPosition - b.finalPosition)
    .map((rider) => {
      const laps = rider.dataQuality === "ok" ? getMeasuredLapRows(rider) : [];
      const times = new Map(laps.map(({ lapNumber, lapTimeSec }) => [lapNumber, lapTimeSec]));
      const fastest = laps.reduce<(typeof laps)[number] | null>(
        (best, lap) => (best && best.lapTimeSec <= lap.lapTimeSec ? best : lap),
        null,
      );
      return {
        rider,
        lapTimes: lapNumbers.map((lapNumber) => times.get(lapNumber) ?? null),
        fastestLapNumber: fastest?.lapNumber ?? null,
      };
    });
  return { lapNumbers, rows };
}

export function getLapTablePosition(rider: Rider): string {
  if (rider.status === "dnf") return "DNF";
  return rider.officialPositionLabel ?? String(rider.finalPosition);
}

/** 先頭が = + - @ の値は、表計算ソフトで式として実行されないように ' を付ける。 */
function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export function buildLapTableCsv({ lapNumbers, rows }: LapTable): string {
  const lines = [
    ["順位", "AJOCCコード", "選手", ...lapNumbers.map((lap) => `${lap}周目`)],
    ...rows.map(({ rider, lapTimes }) => [
      getLapTablePosition(rider),
      rider.riderId,
      rider.name,
      ...lapTimes.map((time) => (time === null ? "" : formatSecToClock(time))),
    ]),
  ];
  // Excel が文字コードを判別できるように BOM を付ける。
  return `\ufeff${lines.map((line) => line.map(csvCell).join(",")).join("\r\n")}\r\n`;
}
