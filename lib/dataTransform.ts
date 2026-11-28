import {
  isValidRaceLapNumbers,
  type LapRecord,
  type RaceResult,
  type Rider,
} from "@/lib/types";

export function getRiderById(
  race: RaceResult,
  riderId: string,
): Rider | undefined {
  return race.riders.find((r) => r.riderId === riderId);
}

export function getRiderByPosition(
  race: RaceResult,
  position: number,
): Rider | undefined {
  return race.riders.find((r) => r.finalPosition === position);
}

/**
 * Return the source-style integer rank percentage for a numeric position.
 * The source uses accepted starters as the denominator and truncates toward
 * zero; callers decide whether a rider's status is eligible for display.
 */
export function getRankPercent(
  finalPosition: number,
  starterCount: number,
): number | null {
  if (
    !Number.isSafeInteger(finalPosition) ||
    finalPosition <= 0 ||
    !Number.isSafeInteger(starterCount) ||
    starterCount <= 0 ||
    finalPosition > starterCount
  ) {
    return null;
  }

  return Math.floor((finalPosition / starterCount) * 100);
}

/** Return a rider's displayable rank percentage, excluding DNF rows. */
export function getRiderRankPercent(
  race: RaceResult,
  rider: Rider,
): number | null {
  if (rider.status === "dnf") return null;
  return getRankPercent(rider.finalPosition, race.riders.length);
}

function hasValidCheckpointShape(lap: LapRecord): boolean {
  return (
    Number.isInteger(lap.lapNumber) &&
    lap.lapNumber > 0 &&
    Number.isFinite(lap.cumulativeTimeSec) &&
    Number.isFinite(lap.rankAtLap)
  );
}

/** 周回番号を一意に確定できる、有効なチェックポイントだけを返す。 */
export function getValidCheckpoints(rider: Rider): LapRecord[] {
  const candidateLaps = rider.laps.filter(hasValidCheckpointShape);
  const counts = new Map<number, number>();

  for (const lap of candidateLaps) {
    counts.set(lap.lapNumber, (counts.get(lap.lapNumber) ?? 0) + 1);
  }

  return candidateLaps
    .filter((lap) => counts.get(lap.lapNumber) === 1)
    .sort((a, b) => a.lapNumber - b.lapNumber);
}

/** 単周タイムとして意味を持つ、有効な周回だけを返す。 */
export function getValidTimedLaps(rider: Rider): LapRecord[] {
  const checkpoints = getValidCheckpoints(rider);
  const checkpointNumbers = new Set(checkpoints.map((lap) => lap.lapNumber));

  return checkpoints.filter(
    (lap) =>
      Number.isFinite(lap.lapTimeSec) &&
      lap.lapTimeSec > 0 &&
      (lap.lapNumber === 1 || checkpointNumbers.has(lap.lapNumber - 1)),
  );
}

const MIN_REFERENCE_RIDERS = 3;
const MIN_REPAIR_SEQUENCE_CHECKPOINTS = 2;
const LOW_LAP_TIME_OUTLIER_RATIO = 0.25;
const HIGH_LAP_TIME_OUTLIER_RATIO = 1.75;
const REQUIRED_ALIGNMENT_IMPROVEMENT_RATIO = 0.5;

interface CumulativeTimeReference {
  medianSec: number;
  toleranceSec: number;
}

interface AlignmentEvidence {
  rawMedianDeviationSec: number;
  alignedMedianDeviationSec: number;
}

type RiderCheckpointCorrection =
  | { kind: "initial-aggregate" }
  | { kind: "duplicate-checkpoint"; droppedCheckpoint: LapRecord };

export interface RaceAnalysis {
  /** Analysis-only copy; the source RaceResult and its riders are not mutated. */
  race: RaceResult;
  correctedRiderIds: readonly string[];
}

const raceAnalysisCache = new WeakMap<RaceResult, RaceAnalysis>();

/**
 * Detect only clear lap-number anomalies that can be aligned to the race's
 * cumulative-time profile. Ambiguous outliers remain exactly as recorded.
 */
export function createRaceAnalysis(race: RaceResult): RaceAnalysis {
  const cachedAnalysis = raceAnalysisCache.get(race);
  if (cachedAnalysis) return cachedAnalysis;

  const typicalLapTimeSec = getTypicalLapTime(race.riders);
  if (typicalLapTimeSec === null) {
    return cacheRaceAnalysis(race, { race, correctedRiderIds: [] });
  }

  const corrections = new Map<string, RiderCheckpointCorrection>();
  for (const rider of race.riders) {
    if (rider.dataQuality !== "ok") continue;
    const initialAggregate = detectInitialAggregateOffset(
      race,
      rider,
      typicalLapTimeSec,
    );
    const duplicateCheckpoint = detectDuplicateCheckpointOffset(
      race,
      rider,
      typicalLapTimeSec,
    );

    // Multiple independent anomalies in one rider need a separate, stronger
    // sequence solution. Do not guess by stacking corrections.
    if (initialAggregate && duplicateCheckpoint) continue;
    const correction = initialAggregate ?? duplicateCheckpoint;
    if (correction) corrections.set(rider.riderId, correction);
  }

  if (corrections.size === 0) {
    return cacheRaceAnalysis(race, { race, correctedRiderIds: [] });
  }

  const normalizedRiders = race.riders.map((rider) => {
    const correction = corrections.get(rider.riderId);
    return correction
      ? applyRiderCheckpointCorrection(rider, correction)
      : { ...rider, laps: rider.laps.map((lap) => ({ ...lap })) };
  });
  const rankedRiders = recalculateCheckpointRanks(normalizedRiders);
  const raceLapNumbers = [
    ...new Set(
      rankedRiders.flatMap((rider) =>
        getValidCheckpoints(rider).map((lap) => lap.lapNumber),
      ),
    ),
  ].sort((left, right) => left - right);

  const analysis = {
    race: { ...race, riders: rankedRiders, raceLapNumbers },
    correctedRiderIds: [...corrections.keys()],
  };
  return cacheRaceAnalysis(race, analysis);
}

function cacheRaceAnalysis(
  sourceRace: RaceResult,
  analysis: RaceAnalysis,
): RaceAnalysis {
  raceAnalysisCache.set(sourceRace, analysis);
  // The normalized analysis copy is passed through several pure chart and
  // summary helpers. Reuse the same result instead of running detection again.
  raceAnalysisCache.set(analysis.race, analysis);
  return analysis;
}

function getTypicalLapTime(riders: readonly Rider[]): number | null {
  const times = riders
    .filter((rider) => rider.dataQuality === "ok")
    .flatMap((rider) => getValidTimedLaps(rider).map((lap) => lap.lapTimeSec));
  if (times.length < MIN_REFERENCE_RIDERS) return null;
  const median = getMedian(times);
  return Number.isFinite(median) && median > 0 ? median : null;
}

function getCumulativeTimeReference(
  race: RaceResult,
  riderId: string,
  lapNumber: number,
  typicalLapTimeSec: number,
): CumulativeTimeReference | null {
  const values = race.riders
    .filter((rider) => rider.riderId !== riderId && rider.dataQuality === "ok")
    .flatMap((rider) =>
      getValidCheckpoints(rider)
        .filter((lap) => lap.lapNumber === lapNumber)
        .map((lap) => lap.cumulativeTimeSec),
    );
  if (values.length < MIN_REFERENCE_RIDERS) return null;

  const medianSec = getMedian(values);
  if (!Number.isFinite(medianSec) || medianSec <= 0) return null;
  const medianAbsoluteDeviation = getMedian(
    values.map((value) => Math.abs(value - medianSec)),
  );
  return {
    medianSec,
    toleranceSec: Math.max(
      typicalLapTimeSec * 0.25,
      Math.min(medianAbsoluteDeviation * 3, typicalLapTimeSec * 0.5),
    ),
  };
}

function getAlignmentEvidence(
  race: RaceResult,
  riderId: string,
  checkpoints: readonly LapRecord[],
  startIndex: number,
  lapNumberOffset: number,
  typicalLapTimeSec: number,
): AlignmentEvidence | null {
  const rawDeviations: number[] = [];
  const alignedDeviations: number[] = [];

  for (let index = startIndex; index < checkpoints.length; index++) {
    const checkpoint = checkpoints[index];
    if (!checkpoint) return null;
    const rawReference = getCumulativeTimeReference(
      race,
      riderId,
      checkpoint.lapNumber,
      typicalLapTimeSec,
    );
    const alignedReference = getCumulativeTimeReference(
      race,
      riderId,
      checkpoint.lapNumber + lapNumberOffset,
      typicalLapTimeSec,
    );
    if (!alignedReference) return null;

    const alignedDeviation = Math.abs(
      checkpoint.cumulativeTimeSec - alignedReference.medianSec,
    );
    if (alignedDeviation > alignedReference.toleranceSec) return null;
    if (rawReference) {
      rawDeviations.push(
        Math.abs(checkpoint.cumulativeTimeSec - rawReference.medianSec),
      );
    }
    alignedDeviations.push(alignedDeviation);
  }

  if (
    rawDeviations.length < MIN_REPAIR_SEQUENCE_CHECKPOINTS + 1 ||
    alignedDeviations.length < MIN_REPAIR_SEQUENCE_CHECKPOINTS + 1
  ) {
    return null;
  }
  return {
    rawMedianDeviationSec: getMedian(rawDeviations),
    alignedMedianDeviationSec: getMedian(alignedDeviations),
  };
}

function areConsecutiveCheckpoints(checkpoints: readonly LapRecord[]): boolean {
  return checkpoints.every((checkpoint, index) => {
    if (index === 0) return true;
    const previous = checkpoints[index - 1];
    return (
      previous !== undefined && checkpoint.lapNumber === previous.lapNumber + 1
    );
  });
}

function hasStrictlyIncreasingCumulativeTimes(
  checkpoints: readonly LapRecord[],
): boolean {
  return checkpoints.every((checkpoint, index) => {
    if (checkpoint.cumulativeTimeSec <= 0) return false;
    if (index === 0) return true;
    const previous = checkpoints[index - 1];
    return (
      previous !== undefined &&
      checkpoint.cumulativeTimeSec > previous.cumulativeTimeSec
    );
  });
}

function detectInitialAggregateOffset(
  race: RaceResult,
  rider: Rider,
  typicalLapTimeSec: number,
): RiderCheckpointCorrection | null {
  const checkpoints = getValidCheckpoints(rider);
  const first = checkpoints[0];
  if (
    checkpoints.length < MIN_REPAIR_SEQUENCE_CHECKPOINTS + 1 ||
    !first ||
    first.lapNumber !== 1 ||
    !Number.isFinite(first.lapTimeSec) ||
    first.lapTimeSec <= typicalLapTimeSec * HIGH_LAP_TIME_OUTLIER_RATIO ||
    Math.abs(first.lapTimeSec - first.cumulativeTimeSec) >
      Math.max(3, typicalLapTimeSec * 0.05) ||
    !areConsecutiveCheckpoints(checkpoints) ||
    !hasStrictlyIncreasingCumulativeTimes(checkpoints)
  ) {
    return null;
  }

  const currentReference = getCumulativeTimeReference(
    race,
    rider.riderId,
    first.lapNumber,
    typicalLapTimeSec,
  );
  const nextReference = getCumulativeTimeReference(
    race,
    rider.riderId,
    first.lapNumber + 1,
    typicalLapTimeSec,
  );
  if (!currentReference || !nextReference) return null;

  const currentDeviation = Math.abs(
    first.cumulativeTimeSec - currentReference.medianSec,
  );
  const nextDeviation = Math.abs(
    first.cumulativeTimeSec - nextReference.medianSec,
  );
  if (
    nextDeviation > nextReference.toleranceSec ||
    currentDeviation - nextDeviation <
      typicalLapTimeSec * REQUIRED_ALIGNMENT_IMPROVEMENT_RATIO ||
    currentDeviation <= currentReference.toleranceSec
  ) {
    return null;
  }

  const evidence = getAlignmentEvidence(
    race,
    rider.riderId,
    checkpoints,
    0,
    1,
    typicalLapTimeSec,
  );
  if (
    !evidence ||
    evidence.rawMedianDeviationSec - evidence.alignedMedianDeviationSec <
      typicalLapTimeSec * REQUIRED_ALIGNMENT_IMPROVEMENT_RATIO
  ) {
    return null;
  }

  return { kind: "initial-aggregate" };
}

function detectDuplicateCheckpointOffset(
  race: RaceResult,
  rider: Rider,
  typicalLapTimeSec: number,
): RiderCheckpointCorrection | null {
  const checkpoints = getValidCheckpoints(rider);
  if (
    checkpoints.length < MIN_REPAIR_SEQUENCE_CHECKPOINTS + 2 ||
    !areConsecutiveCheckpoints(checkpoints) ||
    !hasStrictlyIncreasingCumulativeTimes(checkpoints)
  ) {
    return null;
  }

  const candidates: LapRecord[] = [];
  for (
    let index = 1;
    index < checkpoints.length - MIN_REPAIR_SEQUENCE_CHECKPOINTS;
    index++
  ) {
    const previous = checkpoints[index - 1];
    const current = checkpoints[index];
    if (!previous || !current) continue;

    const cumulativeIncrement =
      current.cumulativeTimeSec - previous.cumulativeTimeSec;
    if (
      !Number.isFinite(current.lapTimeSec) ||
      current.lapTimeSec <= 0 ||
      current.lapTimeSec >= typicalLapTimeSec * LOW_LAP_TIME_OUTLIER_RATIO ||
      cumulativeIncrement <= 0 ||
      cumulativeIncrement >= typicalLapTimeSec * LOW_LAP_TIME_OUTLIER_RATIO ||
      Math.abs(current.lapTimeSec - cumulativeIncrement) >
        Math.max(2, typicalLapTimeSec * 0.05)
    ) {
      continue;
    }

    const previousReference = getCumulativeTimeReference(
      race,
      rider.riderId,
      previous.lapNumber,
      typicalLapTimeSec,
    );
    const currentReference = getCumulativeTimeReference(
      race,
      rider.riderId,
      current.lapNumber,
      typicalLapTimeSec,
    );
    if (!previousReference || !currentReference) continue;

    const previousDeviation = Math.abs(
      previous.cumulativeTimeSec - previousReference.medianSec,
    );
    const duplicateDeviation = Math.abs(
      current.cumulativeTimeSec - previousReference.medianSec,
    );
    const rawDeviation = Math.abs(
      current.cumulativeTimeSec - currentReference.medianSec,
    );
    if (
      previousDeviation > previousReference.toleranceSec ||
      duplicateDeviation > previousReference.toleranceSec ||
      rawDeviation <= currentReference.toleranceSec ||
      rawDeviation - duplicateDeviation <
        typicalLapTimeSec * REQUIRED_ALIGNMENT_IMPROVEMENT_RATIO
    ) {
      continue;
    }

    const evidence = getAlignmentEvidence(
      race,
      rider.riderId,
      checkpoints,
      index + 1,
      -1,
      typicalLapTimeSec,
    );
    if (
      evidence &&
      evidence.rawMedianDeviationSec - evidence.alignedMedianDeviationSec >=
        typicalLapTimeSec * REQUIRED_ALIGNMENT_IMPROVEMENT_RATIO
    ) {
      candidates.push(current);
    }
  }

  return candidates.length === 1
    ? { kind: "duplicate-checkpoint", droppedCheckpoint: candidates[0]! }
    : null;
}

function applyRiderCheckpointCorrection(
  rider: Rider,
  correction: RiderCheckpointCorrection,
): Rider {
  const checkpoints = getValidCheckpoints(rider);
  const droppedIndex =
    correction.kind === "duplicate-checkpoint"
      ? checkpoints.indexOf(correction.droppedCheckpoint)
      : -1;
  const transformedBySourceLap = new Map<LapRecord, LapRecord | null>();

  checkpoints.forEach((checkpoint, index) => {
    if (index === droppedIndex) {
      transformedBySourceLap.set(checkpoint, null);
      return;
    }
    const lapNumberOffset =
      correction.kind === "initial-aggregate"
        ? 1
        : index > droppedIndex
          ? -1
          : 0;
    let transformed: LapRecord = {
      ...checkpoint,
      lapNumber: checkpoint.lapNumber + lapNumberOffset,
    };

    if (
      correction.kind === "duplicate-checkpoint" &&
      index === droppedIndex + 1
    ) {
      const previousValidCheckpoint = checkpoints[droppedIndex - 1];
      if (
        previousValidCheckpoint &&
        transformed.lapNumber === previousValidCheckpoint.lapNumber + 1
      ) {
        const recomputedLapTime =
          transformed.cumulativeTimeSec -
          previousValidCheckpoint.cumulativeTimeSec;
        transformed = {
          ...transformed,
          lapTimeSec:
            Number.isFinite(recomputedLapTime) && recomputedLapTime > 0
              ? recomputedLapTime
              : 0,
        };
      }
    }

    // The first two corrected laps are not used for lap-time analysis; their
    // cumulative checkpoints remain available for rank and gap analysis.
    if (transformed.lapNumber < 3) {
      transformed = { ...transformed, lapTimeSec: 0 };
    }
    transformedBySourceLap.set(checkpoint, transformed);
  });

  return {
    ...rider,
    laps: rider.laps.flatMap((lap) => {
      if (!transformedBySourceLap.has(lap)) return [{ ...lap }];
      const transformed = transformedBySourceLap.get(lap);
      return transformed ? [transformed] : [];
    }),
  };
}

function recalculateCheckpointRanks(riders: readonly Rider[]): Rider[] {
  const checkpointsByLap = new Map<
    number,
    { riderId: string; finalPosition: number; lap: LapRecord }[]
  >();

  for (const rider of riders) {
    if (rider.dataQuality !== "ok") continue;
    for (const lap of getValidCheckpoints(rider)) {
      const entries = checkpointsByLap.get(lap.lapNumber) ?? [];
      entries.push({
        riderId: rider.riderId,
        finalPosition: rider.finalPosition,
        lap,
      });
      checkpointsByLap.set(lap.lapNumber, entries);
    }
  }

  const rankByCheckpoint = new Map<LapRecord, number>();
  for (const entries of checkpointsByLap.values()) {
    entries.sort(
      (left, right) =>
        left.lap.cumulativeTimeSec - right.lap.cumulativeTimeSec ||
        left.finalPosition - right.finalPosition ||
        left.riderId.localeCompare(right.riderId),
    );
    let previousCumulativeTime: number | null = null;
    let previousRank = 0;
    entries.forEach((entry, index) => {
      if (entry.lap.cumulativeTimeSec !== previousCumulativeTime) {
        previousRank = index + 1;
        previousCumulativeTime = entry.lap.cumulativeTimeSec;
      }
      rankByCheckpoint.set(entry.lap, previousRank);
    });
  }

  return riders.map((rider) => ({
    ...rider,
    laps: rider.laps.map((lap) => {
      const rankAtLap = rankByCheckpoint.get(lap);
      return rankAtLap === undefined ? lap : { ...lap, rankAtLap };
    }),
  }));
}

/** Timed values from an analysis-normalized rider; raw data requires a race. */
export function getLapTimeAnalysisLaps(rider: Rider): LapRecord[] {
  return getValidTimedLaps(rider);
}

export interface LapTimeRankPoint extends Record<string, number | undefined> {
  lapNumber: number;
}

interface LapTimeRankCandidate {
  riderId: string;
  lapTimeSec: number;
  order: number;
}

function rankLapTimeCandidates(
  candidates: readonly LapTimeRankCandidate[],
): Map<string, number> {
  const ordered = [...candidates].sort(
    (left, right) =>
      left.lapTimeSec - right.lapTimeSec || left.order - right.order,
  );
  const ranks = new Map<string, number>();
  let previousTime: number | undefined;
  let currentRank = 0;

  ordered.forEach((candidate, index) => {
    if (index === 0 || candidate.lapTimeSec !== previousTime) {
      currentRank = index + 1;
      previousTime = candidate.lapTimeSec;
    }
    ranks.set(candidate.riderId, currentRank);
  });

  return ranks;
}

/** Rank valid measured lap times for one lap within the supplied race field. */
export function getLapTimeRanksAtLap(
  riders: readonly Rider[],
  lapNumber: number,
): Map<string, number> {
  const candidates = riders.flatMap((rider, order) => {
    const lap = getLapTimeAnalysisLaps(rider).find(
      (candidate) => candidate.lapNumber === lapNumber,
    );
    return lap
      ? [{ riderId: rider.riderId, lapTimeSec: lap.lapTimeSec, order }]
      : [];
  });

  return rankLapTimeCandidates(candidates);
}

/** Sparse per-lap chart data; unavailable values stay absent from each point. */
export function buildLapTimeRankSeries(
  riders: readonly Rider[],
  lapNumbers: readonly number[],
  rankingPopulation: readonly Rider[],
): LapTimeRankPoint[] {
  const lapMaps = new Map(
    rankingPopulation.map((rider) => [
      rider.riderId,
      new Map(getLapTimeAnalysisLaps(rider).map((lap) => [lap.lapNumber, lap])),
    ]),
  );

  return lapNumbers.map((lapNumber) => {
    const candidates = rankingPopulation.flatMap((rider, order) => {
      const lap = lapMaps.get(rider.riderId)?.get(lapNumber);
      return lap
        ? [{ riderId: rider.riderId, lapTimeSec: lap.lapTimeSec, order }]
        : [];
    });
    const ranks = rankLapTimeCandidates(candidates);
    const point: LapTimeRankPoint = { lapNumber };
    for (const rider of riders) {
      const rank = ranks.get(rider.riderId);
      if (rank !== undefined) point[rider.riderId] = rank;
    }
    return point;
  });
}

export interface MeasuredLapRow {
  lapNumber: number;
  lapTimeSec: number;
  cumulativeTimeSec: number;
  rankAtLap: number;
}

export interface LapStatistics {
  fastestLap: MeasuredLapRow | null;
  averageLapTimeSec: number | null;
}

export function getMeasuredLapRows(rider: Rider): MeasuredLapRow[] {
  return getLapTimeAnalysisLaps(rider).map(
    ({ lapNumber, lapTimeSec, cumulativeTimeSec, rankAtLap }) => ({
      lapNumber,
      lapTimeSec,
      cumulativeTimeSec,
      rankAtLap,
    }),
  );
}

export function getLapStatistics(rider: Rider): LapStatistics {
  const laps = getMeasuredLapRows(rider);
  if (laps.length === 0) {
    return { fastestLap: null, averageLapTimeSec: null };
  }

  const fastestLap = laps.reduce((fastest, current) => {
    if (
      current.lapTimeSec < fastest.lapTimeSec ||
      (current.lapTimeSec === fastest.lapTimeSec &&
        current.lapNumber < fastest.lapNumber)
    ) {
      return current;
    }
    return fastest;
  });
  const averageLapTimeSec =
    laps.reduce((total, current) => total + current.lapTimeSec, 0) /
    laps.length;

  return { fastestLap, averageLapTimeSec };
}

export interface LapTimeChartPresentation {
  /** 既定で1周目をラップ系のグラフから隠すか（1周目が外れ値のとき） */
  excludeFirstLap: boolean;
  /** 1周目と2周目以降の両方に計測値があり、表示・非表示を切り替えられるか */
  firstLapToggleAvailable: boolean;
}

const MIN_FIRST_LAP_COMPARISON_RIDERS = 3;
/** 1周目が2周目以降の中央値より、この割合以上長い・短いと外れ値とみなす（STARTLOOP-1） */
const FIRST_LAP_OUTLIER_RATIO = 0.3;
const FIRST_LAP_SUPPORT_FRACTION = 0.75;

/**
 * Detect a race-wide start-loop effect for the lap-time and pace charts only.
 * Raw measurements and lap-detail values remain unchanged.
 */
export function getLapTimeChartPresentation(
  race: RaceResult,
): LapTimeChartPresentation {
  let firstLapToggleAvailable = false;
  const firstLapRatios = race.riders.flatMap((rider) => {
    if (rider.dataQuality !== "ok") return [];

    const timedLaps = getValidTimedLaps(rider);
    const firstLap = timedLaps.find((lap) => lap.lapNumber === 1);
    const laterLapTimes = timedLaps
      .filter((lap) => lap.lapNumber >= 2)
      .map((lap) => lap.lapTimeSec);
    if (firstLap && laterLapTimes.length > 0) firstLapToggleAvailable = true;
    if (!firstLap || laterLapTimes.length < 2) return [];

    const typicalLaterLap = getMedian(laterLapTimes);
    return typicalLaterLap > 0 ? [firstLap.lapTimeSec / typicalLaterLap] : [];
  });

  if (firstLapRatios.length < MIN_FIRST_LAP_COMPARISON_RIDERS) {
    return { excludeFirstLap: false, firstLapToggleAvailable };
  }

  const requiredSupport = Math.ceil(
    firstLapRatios.length * FIRST_LAP_SUPPORT_FRACTION,
  );
  const medianRatio = getMedian(firstLapRatios);
  const isLong = (ratio: number) => ratio >= 1 + FIRST_LAP_OUTLIER_RATIO - 1e-9;
  const isShort = (ratio: number) => ratio <= 1 - FIRST_LAP_OUTLIER_RATIO + 1e-9;
  const excludeFirstLap =
    (isLong(medianRatio) && firstLapRatios.filter(isLong).length >= requiredSupport) ||
    (isShort(medianRatio) && firstLapRatios.filter(isShort).length >= requiredSupport);

  return { excludeFirstLap, firstLapToggleAvailable };
}

export type RaceStoryPaceTrend = "improved" | "maintained" | "declined";

export interface RaceStoryRankChange {
  lapNumber: number;
  positions: number;
  direction: "gained" | "lost";
}

export interface RaceStory {
  highestRank: { lapNumber: number; rank: number } | null;
  maximumRankChange: RaceStoryRankChange | null;
  narrative: string;
  available: boolean;
  paceTrend: RaceStoryPaceTrend | null;
  netRankChange: number | null;
  phaseNarratives?: readonly string[];
}

const RACE_STORY_UNAVAILABLE =
  "記録が限られるため、レース展開は評価できません。";

/**
 * Build a conservative race-level story from observed ranks and same-lap
 * timing. It is intentionally not an incident or cause detector.
 */
export function getRaceStory(
  race: RaceResult,
  riderId: string,
): RaceStory | null {
  const analysisRace = createRaceAnalysis(race).race;
  const selectedRider = getRiderById(analysisRace, riderId);
  if (!selectedRider) return null;

  const selectedCheckpoints = getValidCheckpoints(selectedRider);
  const highestRank = getHighestObservedRank(selectedCheckpoints);
  const maximumRankChange = getMaximumObservedRankChange(selectedCheckpoints);
  const firstCheckpoint = selectedCheckpoints.at(0);
  const lastCheckpoint = selectedCheckpoints.at(-1);
  const phaseNarratives = getRaceStoryPhaseNarratives(
    analysisRace,
    selectedRider,
    selectedCheckpoints,
  );
  const netRankChange =
    firstCheckpoint && lastCheckpoint && firstCheckpoint !== lastCheckpoint
      ? firstCheckpoint.rankAtLap - lastCheckpoint.rankAtLap
      : null;

  const unavailable = (): RaceStory => ({
    highestRank,
    maximumRankChange,
    narrative: RACE_STORY_UNAVAILABLE,
    available: false,
    paceTrend: null,
    netRankChange,
    ...(phaseNarratives ? { phaseNarratives } : {}),
  });

  if (!firstCheckpoint || !lastCheckpoint || netRankChange === null) {
    return unavailable();
  }

  const selectedTimedLaps = getLapTimeAnalysisLaps(selectedRider);
  if (selectedTimedLaps.length === 0) return unavailable();

  const lastRankMovement = getLastObservedRankMovement(selectedCheckpoints);
  const competitiveEndLap =
    lastRankMovement?.lapNumber ?? lastCheckpoint.lapNumber;
  const finalLeadStartLap = getFinalLeadStartLap(selectedCheckpoints);
  if (finalLeadStartLap !== null && finalLeadStartLap <= competitiveEndLap) {
    return {
      highestRank,
      maximumRankChange,
      narrative:
        finalLeadStartLap === firstCheckpoint.lapNumber
          ? "首位を守り切りました。"
          : `${finalLeadStartLap}周目に首位へ上がり、そのまま首位を守り切りました。`,
      available: true,
      paceTrend: null,
      netRankChange,
      ...(phaseNarratives ? { phaseNarratives } : {}),
    };
  }

  const meanSelectedLap =
    selectedTimedLaps.reduce((total, lap) => total + lap.lapTimeSec, 0) /
    selectedTimedLaps.length;
  const cohort = getRaceStoryCohort(
    analysisRace,
    selectedRider,
    firstCheckpoint.lapNumber,
    competitiveEndLap,
  );
  const changes = cohort.flatMap((peer) => {
    const sharedTimedLaps = getSharedTimedLaps(
      selectedTimedLaps,
      getLapTimeAnalysisLaps(peer),
      new Set(
        selectedCheckpoints
          .filter((lap) => lap.lapNumber <= competitiveEndLap)
          .map((lap) => lap.lapNumber),
      ),
    );
    if (sharedTimedLaps.length < 2) return [];

    const early = sharedTimedLaps[0];
    const late = sharedTimedLaps.at(-1);
    if (!late) return [];
    if (!hasCompetitiveTimeGap(early, late, meanSelectedLap)) return [];
    return [
      late.peer.lapTimeSec -
        late.selected.lapTimeSec -
        (early.peer.lapTimeSec - early.selected.lapTimeSec),
    ];
  });

  if (changes.length < 2) return unavailable();

  const tolerance = Math.max(3, meanSelectedLap * 0.02);
  const relativePaceChange = getMedian(changes);
  const paceTrend: RaceStoryPaceTrend =
    relativePaceChange > tolerance
      ? "improved"
      : relativePaceChange < -tolerance
        ? "declined"
        : "maintained";

  return {
    highestRank,
    maximumRankChange,
    narrative: getRaceStoryNarrative(paceTrend, netRankChange),
    available: true,
    paceTrend,
    netRankChange,
    ...(phaseNarratives ? { phaseNarratives } : {}),
  };
}

function getRaceStoryPhaseNarratives(
  race: RaceResult,
  selectedRider: Rider,
  checkpoints: readonly LapRecord[],
): readonly string[] | null {
  if (checkpoints.length <= 5) return null;
  const splitIndex = Math.ceil(checkpoints.length / 2);
  return [
    getRaceStoryPhaseNarrative(
      "前半",
      race,
      selectedRider,
      checkpoints.slice(0, splitIndex),
    ),
    getRaceStoryPhaseNarrative(
      "後半",
      race,
      selectedRider,
      checkpoints.slice(splitIndex),
    ),
  ];
}

function getRaceStoryPhaseNarrative(
  label: "前半" | "後半",
  race: RaceResult,
  selectedRider: Rider,
  checkpoints: readonly LapRecord[],
): string {
  const first = checkpoints.at(0);
  const last = checkpoints.at(-1);
  if (!first || !last || first === last)
    return `${label}: 記録が限られるため評価できません。`;

  const lapNumbers = new Set(checkpoints.map((lap) => lap.lapNumber));
  const selectedTimedLaps = getLapTimeAnalysisLaps(selectedRider).filter(
    (lap) => lapNumbers.has(lap.lapNumber),
  );
  if (selectedTimedLaps.length < 2) {
    return `${label}: ${first.rankAtLap}位→${last.rankAtLap}位、ペースは評価できません。`;
  }

  const meanSelectedLap =
    selectedTimedLaps.reduce((total, lap) => total + lap.lapTimeSec, 0) /
    selectedTimedLaps.length;
  const cohort = getRaceStoryCohort(
    race,
    selectedRider,
    first.lapNumber,
    last.lapNumber,
  );
  const changes = cohort.flatMap((peer) => {
    const shared = getSharedTimedLaps(
      selectedTimedLaps,
      getLapTimeAnalysisLaps(peer),
      lapNumbers,
    );
    if (shared.length < 2) return [];
    const early = shared[0];
    const late = shared.at(-1);
    if (!late || !hasCompetitiveTimeGap(early, late, meanSelectedLap))
      return [];
    return [
      late.peer.lapTimeSec -
        late.selected.lapTimeSec -
        (early.peer.lapTimeSec - early.selected.lapTimeSec),
    ];
  });
  if (changes.length < 2) {
    return `${label}: ${first.rankAtLap}位→${last.rankAtLap}位、ペースは評価できません。`;
  }

  const tolerance = Math.max(3, meanSelectedLap * 0.02);
  const change = getMedian(changes);
  const pace =
    change > tolerance
      ? "相対ペースを上げました。"
      : change < -tolerance
        ? "相対ペースを下げました。"
        : "相対ペースはおおむね維持でした。";
  return `${label}: ${first.rankAtLap}位→${last.rankAtLap}位、${pace}`;
}

function getLastObservedRankMovement(
  checkpoints: readonly LapRecord[],
): LapRecord | null {
  for (let index = checkpoints.length - 1; index >= 1; index--) {
    const current = checkpoints[index];
    const previous = checkpoints[index - 1];
    if (
      current &&
      previous &&
      current.lapNumber === previous.lapNumber + 1 &&
      current.rankAtLap !== previous.rankAtLap
    ) {
      return current;
    }
  }
  return null;
}

function getFinalLeadStartLap(
  checkpoints: readonly LapRecord[],
): number | null {
  const lastCheckpoint = checkpoints.at(-1);
  if (!lastCheckpoint || lastCheckpoint.rankAtLap !== 1) return null;

  let startIndex = checkpoints.length - 1;
  while (startIndex > 0 && checkpoints[startIndex - 1]?.rankAtLap === 1) {
    startIndex--;
  }

  for (let index = startIndex + 1; index < checkpoints.length; index++) {
    const previous = checkpoints[index - 1];
    const current = checkpoints[index];
    if (!previous || !current || current.lapNumber !== previous.lapNumber + 1) {
      return null;
    }
  }

  const leadStart = checkpoints[startIndex];
  if (!leadStart) return null;
  if (startIndex === 0) return leadStart.lapNumber;

  const beforeLead = checkpoints[startIndex - 1];
  return beforeLead && leadStart.lapNumber === beforeLead.lapNumber + 1
    ? leadStart.lapNumber
    : null;
}

function getHighestObservedRank(
  checkpoints: readonly LapRecord[],
): { lapNumber: number; rank: number } | null {
  const highest = checkpoints.reduce<LapRecord | null>((best, checkpoint) => {
    if (
      best === null ||
      checkpoint.rankAtLap < best.rankAtLap ||
      (checkpoint.rankAtLap === best.rankAtLap &&
        checkpoint.lapNumber < best.lapNumber)
    ) {
      return checkpoint;
    }
    return best;
  }, null);
  return highest
    ? { lapNumber: highest.lapNumber, rank: highest.rankAtLap }
    : null;
}

function getMaximumObservedRankChange(
  checkpoints: readonly LapRecord[],
): RaceStoryRankChange | null {
  let maximum: RaceStoryRankChange | null = null;

  for (let index = 1; index < checkpoints.length; index++) {
    const previous = checkpoints[index - 1];
    const current = checkpoints[index];
    if (!previous || !current || current.lapNumber !== previous.lapNumber + 1)
      continue;

    const change = previous.rankAtLap - current.rankAtLap;
    const positions = Math.abs(change);
    if (positions === 0) continue;
    if (maximum === null || positions > maximum.positions) {
      maximum = {
        lapNumber: current.lapNumber,
        positions,
        direction: change > 0 ? "gained" : "lost",
      };
    }
  }

  return maximum;
}

function getRaceStoryCohort(
  race: RaceResult,
  selectedRider: Rider,
  competitiveStartLap: number,
  competitiveEndLap: number,
): Rider[] {
  const selectedCheckpoints = getValidCheckpoints(selectedRider).filter(
    (lap) =>
      lap.lapNumber >= competitiveStartLap &&
      lap.lapNumber <= competitiveEndLap,
  );
  const selectedMap = new Map(
    selectedCheckpoints.map((lap) => [lap.lapNumber, lap]),
  );
  const graphablePeers = race.riders.filter(
    (rider) =>
      rider.riderId !== selectedRider.riderId &&
      rider.dataQuality === "ok" &&
      getValidCheckpoints(rider).length > 0,
  );
  const reversalPeers = graphablePeers.filter((peer) =>
    hasRankReversal(
      selectedMap,
      getValidCheckpoints(peer).filter(
        (lap) =>
          lap.lapNumber >= competitiveStartLap &&
          lap.lapNumber <= competitiveEndLap,
      ),
    ),
  );

  if (reversalPeers.length >= 2) return reversalPeers;

  const selectedIds = new Set(reversalPeers.map((peer) => peer.riderId));
  for (const peer of graphablePeers) {
    if (selectedIds.has(peer.riderId)) continue;
    if (
      isWithinFiveRanks(
        selectedMap,
        getValidCheckpoints(peer).filter(
          (lap) =>
            lap.lapNumber >= competitiveStartLap &&
            lap.lapNumber <= competitiveEndLap,
        ),
      )
    ) {
      selectedIds.add(peer.riderId);
    }
  }
  return graphablePeers.filter((peer) => selectedIds.has(peer.riderId));
}

function hasRankReversal(
  selectedMap: ReadonlyMap<number, LapRecord>,
  peerCheckpoints: readonly LapRecord[],
): boolean {
  let firstRelation: number | null = null;
  for (const peer of peerCheckpoints) {
    const selected = selectedMap.get(peer.lapNumber);
    if (!selected) continue;
    const relation = Math.sign(peer.rankAtLap - selected.rankAtLap);
    if (relation === 0) continue;
    if (firstRelation !== null && relation !== firstRelation) return true;
    firstRelation = relation;
  }
  return false;
}

function isWithinFiveRanks(
  selectedMap: ReadonlyMap<number, LapRecord>,
  peerCheckpoints: readonly LapRecord[],
): boolean {
  return peerCheckpoints.some((peer) => {
    const selected = selectedMap.get(peer.lapNumber);
    return (
      selected !== undefined &&
      Math.abs(peer.rankAtLap - selected.rankAtLap) <= 5
    );
  });
}

function getSharedTimedLaps(
  selectedLaps: readonly LapRecord[],
  peerLaps: readonly LapRecord[],
  allowedLapNumbers: ReadonlySet<number>,
): { selected: LapRecord; peer: LapRecord }[] {
  const peerMap = new Map(peerLaps.map((lap) => [lap.lapNumber, lap]));
  return selectedLaps.flatMap((selected) => {
    if (!allowedLapNumbers.has(selected.lapNumber)) return [];
    const peer = peerMap.get(selected.lapNumber);
    return peer && allowedLapNumbers.has(peer.lapNumber)
      ? [{ selected, peer }]
      : [];
  });
}

function hasCompetitiveTimeGap(
  early: { selected: LapRecord; peer: LapRecord },
  late: { selected: LapRecord; peer: LapRecord },
  meanSelectedLap: number,
): boolean {
  const earlySelectedTime = early.selected.cumulativeTimeSec;
  const earlyPeerTime = early.peer.cumulativeTimeSec;
  const lateSelectedTime = late.selected.cumulativeTimeSec;
  const latePeerTime = late.peer.cumulativeTimeSec;

  return (
    Math.abs(earlyPeerTime - earlySelectedTime) <= meanSelectedLap ||
    Math.abs(latePeerTime - lateSelectedTime) <= meanSelectedLap
  );
}

function getMedian(values: readonly number[]): number {
  const ordered = [...values].sort((left, right) => left - right);
  const middle = Math.floor(ordered.length / 2);
  if (ordered.length % 2 === 1) return ordered[middle] ?? 0;
  return ((ordered[middle - 1] ?? 0) + (ordered[middle] ?? 0)) / 2;
}

function getRaceStoryNarrative(
  paceTrend: RaceStoryPaceTrend,
  netRankChange: number,
): string {
  const rankPhrase =
    netRankChange > 0
      ? `順位を${netRankChange}つ上げました。`
      : netRankChange < 0
        ? `順位を${Math.abs(netRankChange)}つ下げました。`
        : "順位を維持しました。";
  const pacePhrase =
    paceTrend === "improved"
      ? "周囲との相対ペースを上げました。"
      : paceTrend === "declined"
        ? "周囲との相対ペースを下げました。"
        : "周囲との相対ペースはおおむね維持でした。";
  const aligned =
    (paceTrend === "improved" && netRankChange > 0) ||
    (paceTrend === "declined" && netRankChange < 0) ||
    (paceTrend === "maintained" && netRankChange === 0);

  if (!aligned) {
    if (netRankChange === 0) return `${rankPhrase}${pacePhrase}`;
    return `${rankPhrase}${pacePhrase}順位変化の理由は記録だけでは特定できません。`;
  }

  const joinedPacePhrase =
    paceTrend === "improved"
      ? "周囲との相対ペースを上げ、"
      : paceTrend === "declined"
        ? "周囲との相対ペースを下げ、"
        : "周囲との相対ペースをおおむね維持し、";
  return `${joinedPacePhrase}${rankPhrase}`;
}

export interface LapDeltaRow {
  lapNumber: number;
  deltas: Record<string, number | undefined>;
}

export function buildLapDeltaRows(
  primaryRider: Rider,
  fixedRiders: Rider[],
): LapDeltaRow[] {
  const fixedLapMaps = fixedRiders.map(
    (rider) => [rider.riderId, buildLapMap(rider, true)] as const,
  );

  return getLapTimeAnalysisLaps(primaryRider).map((primaryLap) => {
    const deltas: Record<string, number | undefined> = {};
    for (const [riderId, fixedLapMap] of fixedLapMaps) {
      const fixedLap = fixedLapMap.get(primaryLap.lapNumber);
      if (fixedLap) {
        deltas[riderId] = fixedLap.lapTimeSec - primaryLap.lapTimeSec;
      }
    }
    return { lapNumber: primaryLap.lapNumber, deltas };
  });
}

export interface MaximumLapLoss {
  fixedRiderId: string;
  lapNumber: number;
  lossSec: number;
}

export function getMaximumLapLoss(
  primaryRider: Rider,
  fixedRiders: Rider[],
): MaximumLapLoss | null {
  const primaryLaps = getLapTimeAnalysisLaps(primaryRider);
  let maximumLoss: (MaximumLapLoss & { fixedRiderOrder: number }) | null = null;

  for (
    let fixedRiderOrder = 0;
    fixedRiderOrder < fixedRiders.length;
    fixedRiderOrder++
  ) {
    const fixedRider = fixedRiders[fixedRiderOrder];
    const fixedLapMap = buildLapMap(fixedRider, true);
    for (const primaryLap of primaryLaps) {
      const fixedLap = fixedLapMap.get(primaryLap.lapNumber);
      if (!fixedLap) continue;

      const lossSec = primaryLap.lapTimeSec - fixedLap.lapTimeSec;
      if (lossSec <= 0) continue;

      if (
        maximumLoss === null ||
        lossSec > maximumLoss.lossSec ||
        (lossSec === maximumLoss.lossSec &&
          (primaryLap.lapNumber < maximumLoss.lapNumber ||
            (primaryLap.lapNumber === maximumLoss.lapNumber &&
              fixedRiderOrder < maximumLoss.fixedRiderOrder)))
      ) {
        maximumLoss = {
          fixedRiderId: fixedRider.riderId,
          lapNumber: primaryLap.lapNumber,
          lossSec,
          fixedRiderOrder,
        };
      }
    }
  }

  if (!maximumLoss) return null;
  return {
    fixedRiderId: maximumLoss.fixedRiderId,
    lapNumber: maximumLoss.lapNumber,
    lossSec: maximumLoss.lossSec,
  };
}

export function buildLapMap(
  rider: Rider,
  timedOnly = false,
): Map<number, LapRecord> {
  const laps = timedOnly
    ? getLapTimeAnalysisLaps(rider)
    : getValidCheckpoints(rider);
  return new Map(laps.map((lap) => [lap.lapNumber, lap]));
}

export type ChartDetailMetricKind =
  "rank" | "gap" | "pace" | "lap" | "lap-rank";

export interface ChartDetailResult {
  riderId: string;
  value: number | null;
  rankAtLap: number | null;
}

/** Return sparse, raw detail values for one lap without changing chart data. */
export function buildChartDetail(
  primaryRider: Rider,
  riders: Rider[],
  lapNumber: number,
  metricKind: ChartDetailMetricKind,
  race?: RaceResult,
): ChartDetailResult[] {
  const analysisRace = race ? createRaceAnalysis(race).race : undefined;
  const resolveAnalysisRider = (rider: Rider) =>
    analysisRace ? (getRiderById(analysisRace, rider.riderId) ?? rider) : rider;
  const selectedRider = resolveAnalysisRider(primaryRider);
  const analysisRiders = riders.map(resolveAnalysisRider);
  const isDifference = metricKind === "gap" || metricKind === "pace";
  const lapTimeRanks =
    metricKind === "lap-rank"
      ? getLapTimeRanksAtLap(analysisRace?.riders ?? analysisRiders, lapNumber)
      : undefined;
  const displayRiders = isDifference
    ? [
        selectedRider,
        ...analysisRiders.filter(
          (rider) => rider.riderId !== selectedRider.riderId,
        ),
      ]
    : analysisRiders;
  const primaryMap = isDifference
    ? buildLapMap(selectedRider, metricKind === "pace")
    : undefined;

  return displayRiders.map((rider) => {
    const riderMap = buildLapMap(
      rider,
      metricKind === "lap" ||
        metricKind === "pace" ||
        metricKind === "lap-rank",
    );
    const riderLap = riderMap.get(lapNumber);

    if (metricKind === "rank") {
      return {
        riderId: rider.riderId,
        value: riderLap?.rankAtLap ?? null,
        rankAtLap: riderLap?.rankAtLap ?? null,
      };
    }

    if (metricKind === "lap") {
      return {
        riderId: rider.riderId,
        value: riderLap?.lapTimeSec ?? null,
        rankAtLap: riderLap?.rankAtLap ?? null,
      };
    }

    if (metricKind === "lap-rank") {
      const rank = lapTimeRanks?.get(rider.riderId) ?? null;
      return {
        riderId: rider.riderId,
        value: rank,
        rankAtLap: null,
      };
    }

    const primaryLap = primaryMap?.get(lapNumber);
    if (rider.riderId === selectedRider.riderId) {
      return {
        riderId: rider.riderId,
        value: primaryLap ? 0 : null,
        rankAtLap: primaryLap?.rankAtLap ?? null,
      };
    }

    const value =
      primaryLap && riderLap
        ? metricKind === "gap"
          ? riderLap.cumulativeTimeSec - primaryLap.cumulativeTimeSec
          : riderLap.lapTimeSec - primaryLap.lapTimeSec
        : null;

    return {
      riderId: rider.riderId,
      value,
      rankAtLap: value === null ? null : (riderLap?.rankAtLap ?? null),
    };
  });
}

function getLastCheckpoint(rider: Rider): LapRecord | undefined {
  return getValidCheckpoints(rider).at(-1);
}

/** そのライダーの最終有効チェックポイント時点の累積タイム（秒）。 */
export function getTotalTimeSec(rider: Rider): number {
  return getLastCheckpoint(rider)?.cumulativeTimeSec ?? 0;
}

/**
 * riderの最終周回とreferenceの同じ周回番号の累積タイムを比較してギャップを出す。
 * riderが周回遅れ（referenceより完走周回数が少ない）の場合、単純な合計タイム差だと
 * 「完走できなかった分」だけマイナスの値になってしまうため、riderが最後に記録した
 * 周回と同じ周回番号の時点でreferenceと比較する。
 */
export function getGapAtRiderFinish(
  rider: Rider,
  reference: Rider,
): number | null {
  const riderLastLap = getLastCheckpoint(rider);
  if (!riderLastLap) return null;

  const referenceLapAtSamePoint = buildLapMap(reference).get(
    riderLastLap.lapNumber,
  );
  if (!referenceLapAtSamePoint) return null;

  return (
    riderLastLap.cumulativeTimeSec - referenceLapAtSamePoint.cumulativeTimeSec
  );
}

/**
 * 秒数を "+1'23"" のような表記に変換する。
 * gapSecが0の場合は "±0"" を返す。
 */
export function formatGapSec(gapSec: number): string {
  const sign = gapSec > 0 ? "+" : gapSec < 0 ? "-" : "±";
  const abs = Math.abs(Math.round(gapSec));
  const min = Math.floor(abs / 60);
  const sec = abs % 60;
  if (min === 0) {
    return `${sign}${sec}"`;
  }
  return `${sign}${min}'${String(sec).padStart(2, "0")}"`;
}

/** 秒数を "7:32" のような mm:ss 表記に変換する（ラップタイム表示用）。 */
export function formatSecToClock(sec: number): string {
  const abs = Math.max(0, Math.round(sec));
  const min = Math.floor(abs / 60);
  const s = abs % 60;
  return `${min}:${String(s).padStart(2, "0")}`;
}

export type RiderResult =
  | {
      kind: "finished";
      position: number;
      totalTimeSec: number;
      gapToLeaderSec: number;
      completedLapNumber: number;
    }
  | {
      kind: "lapped";
      position: number;
      lapDeficit: number;
      completedLapNumber: number;
    }
  | {
      kind: "dnf";
      completedLapNumber: number | null;
      finalCheckpointRank: number | null;
      gapToLeaderAtCheckpointSec: number | null;
    }
  | {
      kind: "unavailable";
      reason: "data-quality" | "no-checkpoints" | "no-leader";
    };

export function getRiderResult(
  race: RaceResult,
  riderId: string,
): RiderResult | null {
  const rider = getRiderById(race, riderId);
  if (!rider) return null;

  if (rider.dataQuality === "error") {
    return { kind: "unavailable", reason: "data-quality" };
  }

  const riderLastLap = getLastCheckpoint(rider);
  const leader = getRiderByPosition(race, 1);
  const leaderLastLap = leader ? getLastCheckpoint(leader) : undefined;

  if (rider.status === "dnf") {
    return {
      kind: "dnf",
      completedLapNumber: riderLastLap?.lapNumber ?? null,
      finalCheckpointRank: riderLastLap?.rankAtLap ?? null,
      gapToLeaderAtCheckpointSec:
        riderLastLap && leader ? getGapAtRiderFinish(rider, leader) : null,
    };
  }

  if (!riderLastLap) {
    return { kind: "unavailable", reason: "no-checkpoints" };
  }
  if (!leader || !leaderLastLap) {
    return { kind: "unavailable", reason: "no-leader" };
  }

  if (riderLastLap.lapNumber < leaderLastLap.lapNumber) {
    return {
      kind: "lapped",
      position: rider.finalPosition,
      lapDeficit: leaderLastLap.lapNumber - riderLastLap.lapNumber,
      completedLapNumber: riderLastLap.lapNumber,
    };
  }

  const gapToLeaderSec = getGapAtRiderFinish(rider, leader);
  if (gapToLeaderSec === null) {
    return { kind: "unavailable", reason: "no-leader" };
  }

  return {
    kind: "finished",
    position: rider.finalPosition,
    totalTimeSec: riderLastLap.cumulativeTimeSec,
    gapToLeaderSec,
    completedLapNumber: riderLastLap.lapNumber,
  };
}

export interface RiderSummary {
  result: RiderResult;
  /** Original collector label for numeric ranks with an official annotation. */
  officialPositionLabel: string | null;
  totalRiders: number;
  rankPercent: number | null;
  promotionZoneRank: number | null;
  promotionGapSec: number | null;
  isInPromotionZone: boolean;
}

export function getRiderSummary(
  race: RaceResult,
  riderId: string,
): RiderSummary | null {
  const analysisRace = createRaceAnalysis(race).race;
  const rider = getRiderById(analysisRace, riderId);
  if (!rider) return null;
  const result = getRiderResult(analysisRace, riderId);
  if (!result) return null;

  const promotionRider =
    analysisRace.promotionZoneRank !== undefined
      ? getRiderByPosition(analysisRace, analysisRace.promotionZoneRank)
      : undefined;

  const promotionGapSec = promotionRider
    ? getGapAtRiderFinish(rider, promotionRider)
    : null;
  const hasOfficialPosition =
    result.kind === "finished" || result.kind === "lapped";

  return {
    result,
    officialPositionLabel:
      rider.status === "annotated-rank"
        ? (rider.officialPositionLabel ?? null)
        : null,
    totalRiders: analysisRace.riders.length,
    rankPercent: getRiderRankPercent(analysisRace, rider),
    promotionZoneRank: analysisRace.promotionZoneRank ?? null,
    promotionGapSec,
    isInPromotionZone:
      hasOfficialPosition &&
      analysisRace.promotionZoneRank !== undefined &&
      rider.finalPosition <= analysisRace.promotionZoneRank,
  };
}

/** レース内の有効チェックポイントにある周回番号を和集合で返す。 */
export function getRaceLapNumbers(race: RaceResult): number[] {
  const analysisRace = createRaceAnalysis(race).race;
  if (isValidRaceLapNumbers(analysisRace.raceLapNumbers)) {
    return [...analysisRace.raceLapNumbers];
  }

  const lapNumbers = new Set<number>();
  for (const rider of analysisRace.riders) {
    for (const lap of getValidCheckpoints(rider)) {
      lapNumbers.add(lap.lapNumber);
    }
  }
  return [...lapNumbers].sort((a, b) => a - b);
}

export function getRaceLapCount(race: RaceResult): number {
  return getRaceLapNumbers(race).length;
}

/** 基準選手(baseRiderId)を±0とした、各対象選手の周回ごとのギャップ推移。 */
export interface GapSeriesPoint {
  lapNumber: number;
  [riderId: string]: number;
}

export function buildGapSeries(
  race: RaceResult,
  baseRiderId: string,
  targetRiderIds: string[],
  lapNumbers: readonly number[],
): GapSeriesPoint[] {
  const analysisRace = createRaceAnalysis(race).race;
  const baseRider = getRiderById(analysisRace, baseRiderId);
  if (!baseRider) return [];

  const baseMap = buildLapMap(baseRider);
  const targetMaps = new Map(
    targetRiderIds.map((riderId) => {
      const rider = getRiderById(analysisRace, riderId);
      return [
        riderId,
        rider ? buildLapMap(rider) : new Map<number, LapRecord>(),
      ];
    }),
  );
  const points: GapSeriesPoint[] = [];

  for (const lapNumber of lapNumbers) {
    const point: GapSeriesPoint = { lapNumber };
    const baseLap = baseMap.get(lapNumber);
    if (!baseLap) {
      points.push(point);
      continue;
    }

    for (const riderId of targetRiderIds) {
      const lap = targetMaps.get(riderId)?.get(lapNumber);
      if (lap) {
        const gapSec = lap.cumulativeTimeSec - baseLap.cumulativeTimeSec;
        if (Number.isFinite(gapSec)) {
          point[riderId] = gapSec;
        }
      }
    }
    points.push(point);
  }

  return points;
}

/**
 * 基準選手(baseRiderId)に対する、各対象選手の周回ごとの「その周だけのペース差」。
 * プラス＝その周は相手の方がラップタイムが長かった（差が縮む方向）、
 * マイナス＝相手の方が速かった（差が広がる方向）。
 */
export function buildPaceDeltaSeries(
  race: RaceResult,
  baseRiderId: string,
  targetRiderIds: string[],
): GapSeriesPoint[] {
  const analysisRace = createRaceAnalysis(race).race;
  const baseRider = getRiderById(analysisRace, baseRiderId);
  if (!baseRider) return [];

  const baseMap = buildLapMap(baseRider, true);
  const targetMaps = new Map(
    targetRiderIds.map((riderId) => {
      const rider = getRiderById(analysisRace, riderId);
      return [
        riderId,
        rider ? buildLapMap(rider, true) : new Map<number, LapRecord>(),
      ];
    }),
  );
  const points: GapSeriesPoint[] = [];

  for (const lapNumber of getRaceLapNumbers(analysisRace)) {
    const point: GapSeriesPoint = { lapNumber };
    const baseLap = baseMap.get(lapNumber);
    if (!baseLap) {
      points.push(point);
      continue;
    }

    for (const riderId of targetRiderIds) {
      const lap = targetMaps.get(riderId)?.get(lapNumber);
      if (lap) {
        point[riderId] = lap.lapTimeSec - baseLap.lapTimeSec;
      }
    }
    points.push(point);
  }

  return points;
}
