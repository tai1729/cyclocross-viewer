import type { RiderDiscoveryAppearance } from "@/lib/riderDiscovery";
import { serializeRaceUrlState } from "@/lib/urlState";

/** その選手を注目選手にして、出場したカテゴリーを開くリンク。 */
export function appearanceHref(riderId: string, appearance: RiderDiscoveryAppearance): string {
  const query = serializeRaceUrlState({
    season: appearance.season,
    series: appearance.series,
    category: appearance.categoryId,
    rider: riderId,
    compare: 2,
    fixed: [],
    tab: "rank",
    lap: null,
    unknownParams: [],
  });
  return `/race/${encodeURIComponent(appearance.meetId)}?${query}`;
}
