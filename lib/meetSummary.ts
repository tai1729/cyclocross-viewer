import type { MeetCategory, RaceResult, Rider } from "@/lib/types";

export interface CategoryPodium {
  category: MeetCategory;
  starters: number;
  podium: Rider[];
}

/** 上位3名。DNF の内部連番は順位として扱わない。 */
export function getCategoryPodium(category: MeetCategory, race: RaceResult): CategoryPodium {
  return {
    category,
    starters: race.riders.length,
    podium: race.riders
      .filter((rider) => rider.status !== "dnf" && rider.finalPosition <= 3)
      .sort((left, right) => left.finalPosition - right.finalPosition),
  };
}
