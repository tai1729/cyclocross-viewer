import { cache } from "react";
import { DATA_BASE_URL, fetchRaceResult } from "@/lib/dataSource";
import { getPositionLabel } from "@/lib/riderHistory";
import type { MeetEntry, RaceResult } from "@/lib/types";

export interface SharedView {
  categoryName: string;
  rider: { name: string; positionLabel: string; starters: number } | null;
}

const getRace = cache((raceId: string) =>
  fetchRaceResult(`${DATA_BASE_URL}/data/race-${encodeURIComponent(raceId)}.json`),
);

function findCategory(meet: MeetEntry, categoryId: string | null) {
  return categoryId
    ? meet.categories.find(({ raceId }) => raceId === categoryId)
    : [...meet.categories].sort((left, right) => left.order - right.order)[0];
}

/** 共有画像のグラフに使うレース。指定がなければ先頭のカテゴリー。 */
export async function getSharedRace(
  meet: MeetEntry,
  categoryId: string | null,
): Promise<{ categoryName: string; race: RaceResult } | null> {
  const category = findCategory(meet, categoryId);
  if (!category) return null;
  const race = await getRace(category.raceId).catch(() => null);
  return race ? { categoryName: category.name, race } : null;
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
        ? { name: rider.name, positionLabel: getPositionLabel(rider), starters: race.riders.length }
        : null,
    };
  } catch {
    return { categoryName: category.name, rider: null };
  }
}
