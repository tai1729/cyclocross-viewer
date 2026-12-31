import Link from "next/link";
import { formatMeetName } from "@/lib/meetName";
import type { MeetLink, MeetNeighbors } from "@/lib/meetNeighbors";

function NeighborLink({ meet, label }: { meet: MeetLink; label: string }) {
  return (
    <Link
      href={`/race/${encodeURIComponent(meet.meetId)}`}
      className="flex min-h-11 min-w-0 flex-col justify-center rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none transition-colors hover:bg-flag-soft focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="text-xs text-muted-foreground">
        {label}・{meet.meetDate}
      </span>
      <span className="break-words font-semibold text-ink">{formatMeetName(meet.meetName)}</span>
    </Link>
  );
}

export function MeetNeighborNav({ neighbors, series }: { neighbors: MeetNeighbors; series: string }) {
  if (!neighbors.previous && !neighbors.next) return null;
  return (
    <nav aria-label={`${series || "同じシリーズ"}の前後の大会`} className="grid min-w-0 gap-2 sm:grid-cols-2">
      {neighbors.previous ? <NeighborLink meet={neighbors.previous} label="← 前の大会" /> : <span className="hidden sm:block" />}
      {neighbors.next ? <NeighborLink meet={neighbors.next} label="次の大会 →" /> : null}
    </nav>
  );
}
