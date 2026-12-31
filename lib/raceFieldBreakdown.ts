import { splitOfficialPositionLabel } from "@/lib/officialPositionLabel";
import type { Rider } from "@/lib/types";

/** 出走者全員の内訳。例: "完走14 / 80%Out 52 / DNF 3" */
export function getRaceFieldBreakdown(riders: readonly Rider[]): string {
  let finished = 0;
  let dnf = 0;
  const annotated = new Map<string, number>();
  for (const rider of riders) {
    if (rider.status === "finished") finished += 1;
    else if (rider.status === "dnf") dnf += 1;
    else {
      const note =
        (rider.officialPositionLabel
          ? splitOfficialPositionLabel(rider.officialPositionLabel).note
          : null) ?? "その他";
      annotated.set(note, (annotated.get(note) ?? 0) + 1);
    }
  }
  return [
    `完走${finished}`,
    ...[...annotated].map(([note, count]) => `${note} ${count}`),
    `DNF ${dnf}`,
  ].join(" / ");
}
