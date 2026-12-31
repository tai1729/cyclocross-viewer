import { cache } from "react";
import { DATA_BASE_URL, fetchRaceResult } from "@/lib/dataSource";
import { getPositionLabel } from "@/lib/riderHistory";
import type { MeetEntry } from "@/lib/types";

export interface SharedView {
  categoryName: string;
  rider: { name: string; positionLabel: string } | null;
}

const getRace = cache((raceId: string) =>
  fetchRaceResult(`${DATA_BASE_URL}/data/race-${encodeURIComponent(raceId)}.json`),
);

function findCategory(meet: MeetEntry, categoryId: string | null) {
  return categoryId
    ? meet.categories.find(({ raceId }) => raceId === categoryId)
    : [...meet.categories].sort((left, right) => left.order - right.order)[0];
}

/** 共有リンクのカテゴリーと選手。大会にない値や取得できない選手は無視する。 */
export async function getSharedView(
  meet: MeetEntry,
  categoryId: string | null,
  riderId: string | null,
): Promise<SharedView | null> {
  const category = categoryId || riderId ? findCategory(meet, categoryId) : undefined;
  if (!category) return null;
  if (!riderId) return { categoryName: category.name, rider: null };
  try {
    const race = await getRace(category.raceId);
    const rider = race.riders.find((candidate) => candidate.riderId === riderId);
    return {
      categoryName: category.name,
      rider: rider
        ? { name: rider.name, positionLabel: getPositionLabel(rider) }
        : null,
    };
  } catch {
    return { categoryName: category.name, rider: null };
  }
}
