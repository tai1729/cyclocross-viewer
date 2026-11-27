import { parseRaceUrlState, type RaceUrlState } from "@/lib/urlState";

/** Read a shared race link once; list context now lives in session storage. */
export function initialRaceStateFromQuery(query: string): RaceUrlState {
  return {
    ...parseRaceUrlState(query),
    season: "",
    series: "",
    unknownParams: [],
  };
}
