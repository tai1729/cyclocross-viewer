import { createRaceAnalysis, getValidCheckpoints } from "./dataTransform";
import type { RaceResult } from "./types";

interface Box {
  width: number;
  height: number;
}

export interface GapLine {
  riderId: string;
  path: string;
  end: { x: number; y: number };
}

/** 注目選手の線が枠の下端に張り付かないための余白。 */
const FOCUS_HEADROOM = 1.5;
/** この人数までは、離れた選手も含めて全員を枠に収める。 */
const SMALL_FIELD = 10;

function percentile(sorted: readonly number[], ratio: number): number {
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * ratio))] ?? 0;
}

/**
 * 共有画像に描く、各周回の先頭とのタイム差。上が先頭。欠けた周回はつながない。
 * 大きく離れた選手に縮尺を取られないよう、外れた線は枠の外へ出す。
 */
export function buildGapLines(
  race: RaceResult,
  { width, height }: Box,
  focusId: string | null = null,
): GapLine[] {
  const riders = createRaceAnalysis(race)
    .race.riders.filter(({ dataQuality }) => dataQuality === "ok")
    .map((rider) => ({
      riderId: rider.riderId,
      laps: getValidCheckpoints(rider).sort((left, right) => left.lapNumber - right.lapNumber),
    }));
  const leaders = new Map<number, number>();
  for (const { lapNumber, cumulativeTimeSec } of riders.flatMap(({ laps }) => laps)) {
    leaders.set(lapNumber, Math.min(leaders.get(lapNumber) ?? Infinity, cumulativeTimeSec));
  }
  const lapNumbers = [...leaders.keys()];
  const first = Math.min(...lapNumbers);
  const last = Math.max(...lapNumbers);
  const series = riders.map(({ riderId, laps }) => ({
    riderId,
    points: laps.map(({ lapNumber, cumulativeTimeSec }) => ({
      lapNumber,
      gap: cumulativeTimeSec - (leaders.get(lapNumber) ?? cumulativeTimeSec),
    })),
  }));
  const gaps = series.flatMap(({ points }) => points.map(({ gap }) => gap)).sort((a, b) => a - b);
  const focusGap = Math.max(
    0,
    ...(series.find(({ riderId }) => riderId === focusId)?.points.map(({ gap }) => gap) ?? []),
  );
  const range = Math.max(percentile(gaps, riders.length <= SMALL_FIELD ? 1 : 0.8), focusGap * FOCUS_HEADROOM);
  if (lapNumbers.length < 2 || range <= 0) return [];

  const round = (value: number) => Math.round(value * 10) / 10;
  return series.flatMap(({ riderId, points }) => {
    if (points.length === 0) return [];
    const plotted = points.map(({ lapNumber, gap }) => ({
      lapNumber,
      x: round(((lapNumber - first) / (last - first)) * width),
      y: round((gap / range) * height),
    }));
    const path = plotted
      .map(({ lapNumber, x, y }, index) =>
        `${index > 0 && plotted[index - 1].lapNumber === lapNumber - 1 ? "L" : "M"}${x} ${y}`)
      .join("");
    const { x, y } = plotted[plotted.length - 1];
    return [{ riderId, path, end: { x, y } }];
  });
}

/** 言葉の途中で改行せずに入る文字の大きさ。小さくなりすぎるときは途中の改行を許す。 */
export function getTitleLayout(title: string, width: number): { fontSize: number; keepWords: boolean } {
  const measure = (text: string) =>
    [...text].reduce((total, character) => total + (/[\u0020-\u007e]/.test(character) ? 0.62 : 1), 0);
  const length = measure(title);
  const base = length <= 14 ? 76 : length <= 24 ? 64 : length <= 40 ? 52 : 44;
  const longest = Math.max(...title.split(/\s+/).map(measure));
  const fitting = Math.floor(width / longest);
  return fitting >= 40
    ? { fontSize: Math.min(base, fitting), keepWords: true }
    : { fontSize: Math.min(base, 48), keepWords: false };
}
