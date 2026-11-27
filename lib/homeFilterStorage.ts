export const HOME_FILTER_STORAGE_KEY = "ajocc:home-filter";
export const HOME_FILTER_CHANGE_EVENT = "ajocc:home-filter-change";

export interface HomeFilter {
  season: string;
  series: string;
}

export function readHomeFilterRaw(
  storage: Pick<Storage, "getItem"> | null,
): string | null {
  try {
    return storage?.getItem(HOME_FILTER_STORAGE_KEY) ?? null;
  } catch {
    return null;
  }
}

export function parseHomeFilter(raw: string | null): HomeFilter | null {
  if (raw === null) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (
      typeof value === "object" &&
      value !== null &&
      typeof (value as HomeFilter).season === "string" &&
      typeof (value as HomeFilter).series === "string"
    ) {
      return {
        season: (value as HomeFilter).season,
        series: (value as HomeFilter).series,
      };
    }
  } catch {
    // Broken stored values fall back to the unfiltered list.
  }
  return null;
}

export function readHomeFilter(
  storage: Pick<Storage, "getItem"> | null,
): HomeFilter | null {
  return parseHomeFilter(readHomeFilterRaw(storage));
}

export function writeHomeFilter(
  storage: Pick<Storage, "setItem"> | null,
  value: HomeFilter,
): void {
  try {
    storage?.setItem(
      HOME_FILTER_STORAGE_KEY,
      JSON.stringify({ season: value.season, series: value.series }),
    );
  } catch {
    // Private mode or quota errors only cost the remembered filter.
  }
}
