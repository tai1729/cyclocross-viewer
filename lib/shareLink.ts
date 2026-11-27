import { serializeRaceUrlState, type RaceUrlState } from "@/lib/urlState";

export function buildRaceShareUrl(
  origin: string,
  meetId: string,
  state: RaceUrlState | null,
  includeView: boolean,
): string {
  const base = `${origin}/race/${encodeURIComponent(meetId)}`;
  if (!includeView || !state) return base;
  const query = serializeRaceUrlState({
    ...state,
    season: "",
    series: "",
    unknownParams: [],
  });
  return query ? `${base}?${query}` : base;
}
