"use client";

import { useCallback, useEffect, useState } from "react";
import type { RiderDiscoveryMatch } from "@/lib/riderDiscovery";

type LookupStatus = "loading" | "ready" | "error";
interface LookupState {
  key: string;
  status: LookupStatus;
  riders: RiderDiscoveryMatch[];
}

const TTL_MS = 10 * 60 * 1000;
const cache = new Map<string, { expiresAt: number; request: Promise<RiderDiscoveryMatch[]> }>();

function lookup(key: string): Promise<RiderDiscoveryMatch[]> {
  const cached = cache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.request;
  const request = fetch(`/api/riders/lookup?${key}`).then(async (response) => {
    if (!response.ok) throw new Error("rider-lookup-failed");
    const body: unknown = await response.json();
    const riders = (body as { riders?: unknown } | null)?.riders;
    if (!Array.isArray(riders)) throw new Error("rider-lookup-invalid");
    return riders as RiderDiscoveryMatch[];
  });
  cache.set(key, { expiresAt: Date.now() + TTL_MS, request });
  request.catch(() => cache.delete(key));
  return request;
}

export function useRiderLookup(riderIds: readonly string[]) {
  const key = [...riderIds].sort().map((id) => `id=${encodeURIComponent(id)}`).join("&");
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<LookupState>({ key: "", status: "ready", riders: [] });

  useEffect(() => {
    if (!key) return;
    let active = true;
    lookup(key).then(
      (riders) => active && setState({ key, status: "ready", riders }),
      () => active && setState({ key, status: "error", riders: [] }),
    );
    return () => {
      active = false;
    };
  }, [attempt, key]);

  const retry = useCallback(() => {
    setState((current) => ({ ...current, status: "loading" }));
    setAttempt((current) => current + 1);
  }, []);

  const isCurrent = state.key === key;
  return {
    status: isCurrent ? state.status : ("loading" as const),
    riders: isCurrent ? state.riders : [],
    retry,
  };
}
