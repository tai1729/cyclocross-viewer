import { getGapAtRiderFinish, getRiderRankPercent } from "@/lib/dataTransform";
import type { RiderDiscoveryAppearance } from "@/lib/riderDiscovery";
import type { RaceResult, Rider } from "@/lib/types";

export interface RiderHistoryRow {
  appearance: RiderDiscoveryAppearance;
  /** レースデータを読めなかったときは null */
  positionLabel: string | null;
  starters: number | null;
  rankPercent: number | null;
}

export function getPositionLabel(rider: Rider): string {
  if (rider.status === "dnf") return "DNF";
  return rider.officialPositionLabel ?? `${rider.finalPosition}位`;
}

export function buildRiderHistory(
  riderId: string,
  appearances: readonly RiderDiscoveryAppearance[],
  races: ReadonlyMap<string, RaceResult>,
): RiderHistoryRow[] {
  return appearances.map((appearance) => {
    const race = races.get(appearance.raceId);
    const rider = race?.riders.find((candidate) => candidate.riderId === riderId);
    return {
      appearance,
      positionLabel: rider ? getPositionLabel(rider) : null,
      starters: race && rider ? race.riders.length : null,
      rankPercent: race && rider ? getRiderRankPercent(race, rider) : null,
    };
  });
}

export interface HeadToHeadMeeting {
  appearance: RiderDiscoveryAppearance;
  ownLabel: string;
  opponentLabel: string;
  outcome: "win" | "loss" | null;
  /** 正なら相手より遅い。同じ周回の記録がなければ null */
  gapSec: number | null;
}

export interface HeadToHead {
  riderId: string;
  name: string;
  wins: number;
  losses: number;
  meetings: HeadToHeadMeeting[];
}

/** 同じレースを走った相手ごとの対戦。勝敗は両者に公式順位があるレースだけで数える。 */
export function buildHeadToHead(
  riderId: string,
  appearances: readonly RiderDiscoveryAppearance[],
  races: ReadonlyMap<string, RaceResult>,
): HeadToHead[] {
  const opponents = new Map<string, HeadToHead>();
  for (const appearance of appearances) {
    const race = races.get(appearance.raceId);
    const own = race?.riders.find((rider) => rider.riderId === riderId);
    if (!race || !own) continue;
    for (const rider of race.riders) {
      if (rider.riderId === riderId) continue;
      let entry = opponents.get(rider.riderId);
      if (!entry) {
        entry = { riderId: rider.riderId, name: rider.name, wins: 0, losses: 0, meetings: [] };
        opponents.set(rider.riderId, entry);
      }
      const ranked = own.status !== "dnf" && rider.status !== "dnf";
      const outcome = ranked ? (own.finalPosition < rider.finalPosition ? "win" : "loss") : null;
      if (outcome === "win") entry.wins += 1;
      if (outcome === "loss") entry.losses += 1;
      entry.meetings.push({
        appearance,
        ownLabel: getPositionLabel(own),
        opponentLabel: getPositionLabel(rider),
        outcome,
        gapSec:
          ranked && own.dataQuality === "ok" && rider.dataQuality === "ok"
            ? getGapAtRiderFinish(own, rider)
            : null,
      });
    }
  }
  return [...opponents.values()].sort(
    (left, right) =>
      right.meetings.length - left.meetings.length || left.name.localeCompare(right.name, "ja"),
  );
}
