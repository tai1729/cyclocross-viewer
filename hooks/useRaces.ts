"use client";

import { useCallback, useEffect, useState } from "react";
import { DATA_BASE_URL, fetchRaceResult } from "@/lib/dataSource";
import type { RaceResult } from "@/lib/types";

const CONCURRENCY = 8;
const cache = new Map<string, Promise<RaceResult>>();

function loadRace(raceId: string): Promise<RaceResult> {
  const cached = cache.get(raceId);
  if (cached) return cached;
  const request = fetchRaceResult(`${DATA_BASE_URL}/data/race-${encodeURIComponent(raceId)}.json`);
  cache.set(raceId, request);
  request.catch(() => cache.delete(raceId));
  return request;
}

interface RacesState {
  key: string;
  races: ReadonlyMap<string, RaceResult>;
  failedCount: number;
}

const NO_RACES: ReadonlyMap<string, RaceResult> = new Map();

/** 複数のレースを読む。全部読み終えてから返す（途中の数で集計しないため）。 */
export function useRaces(raceIds: readonly string[]) {
  const key = raceIds.join(",");
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<RacesState>({ key: "", races: NO_RACES, failedCount: 0 });

  useEffect(() => {
    if (!key) return;
    let active = true;
    const ids = key.split(",");
    const races = new Map<string, RaceResult>();
    let next = 0;
    let failedCount = 0;
    async function worker() {
      while (active && next < ids.length) {
        const raceId = ids[next++];
        try {
          races.set(raceId, await loadRace(raceId));
        } catch {
          failedCount += 1;
        }
      }
    }
    void Promise.all(Array.from({ length: CONCURRENCY }, worker)).then(() => {
      if (active) setState({ key, races, failedCount });
    });
    return () => {
      active = false;
    };
  }, [attempt, key]);

  const retry = useCallback(() => {
    setState({ key: "", races: NO_RACES, failedCount: 0 });
    setAttempt((current) => current + 1);
  }, []);

  const isCurrent = state.key === key;
  return {
    races: isCurrent ? state.races : NO_RACES,
    failedCount: isCurrent ? state.failedCount : 0,
    isLoading: !isCurrent,
    retry,
  };
}
