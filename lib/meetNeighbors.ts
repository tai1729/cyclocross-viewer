import type { MeetEntry } from "@/lib/types";

export type MeetLink = Pick<MeetEntry, "meetId" | "meetName" | "meetDate">;

export interface MeetNeighbors {
  previous: MeetLink | null;
  next: MeetLink | null;
}

const toLink = (meet: MeetEntry | undefined): MeetLink | null =>
  meet ? { meetId: meet.meetId, meetName: meet.meetName, meetDate: meet.meetDate } : null;

/** 同じシーズン・同じシリーズの中で、日付が前後の大会。 */
export function getMeetNeighbors(meets: readonly MeetEntry[], meet: MeetEntry): MeetNeighbors {
  const series = meets
    .filter((other) => other.season === meet.season && other.series === meet.series)
    .sort((a, b) => a.meetDate.localeCompare(b.meetDate) || a.meetId.localeCompare(b.meetId));
  const index = series.findIndex((other) => other.meetId === meet.meetId);
  return index < 0
    ? { previous: null, next: null }
    : { previous: toLink(series[index - 1]), next: toLink(series[index + 1]) };
}
