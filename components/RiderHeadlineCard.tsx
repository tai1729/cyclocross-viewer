import Link from "next/link";
import { FavoriteButton } from "@/components/FavoriteButton";
import type { RiderSummary } from "@/lib/dataTransform";
import {
  getRiderHeadlineStats,
  getRiderRankHeadline,
} from "@/lib/riderHeadline";
import type { Rider } from "@/lib/types";

interface RiderHeadlineCardProps {
  rider: Rider;
  summary: RiderSummary | null;
}

export function RiderHeadlineCard({ rider, summary }: RiderHeadlineCardProps) {
  const rank = getRiderRankHeadline(summary, rider);
  const stats = getRiderHeadlineStats(summary, rider);

  return (
    <section
      data-rider-headline
      aria-label={`${rider.name}の成績`}
      className="flex min-w-0 flex-col gap-2"
    >
      <div className="flex min-w-0 items-center gap-3 rounded-xl border border-paper-line bg-card px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="break-words text-base font-bold text-ink">
            {rider.name}
          </p>
          <p className="break-all font-mono text-xs text-muted-foreground">
            {rider.riderId}
          </p>
            <div className="flex min-w-0 flex-wrap items-center gap-x-4">
              <Link
                href={`/rider/${encodeURIComponent(rider.riderId)}`}
                className="inline-flex min-h-11 items-center rounded-sm text-xs font-semibold text-flag underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                この選手の全成績
              </Link>
              <FavoriteButton riderId={rider.riderId} name={rider.name} />
            </div>
        </div>
        <div className="shrink-0 text-right">
          {rank.kind === "ranked" ? (
            <>
              <span className="block text-xs text-muted-foreground">
                {rank.total}人中
              </span>
              <span className="font-mono text-[1.75rem] leading-none font-bold tabular-nums text-flag">
                {rank.positionLabel.endsWith("位") ? (
                  <>
                    {rank.positionLabel.slice(0, -1)}
                    <span className="text-sm">位</span>
                  </>
                ) : (
                  <span className="text-lg">{rank.positionLabel}</span>
                )}
              </span>
              {rank.lapDeficit !== null ? (
                <span className="block text-xs font-semibold text-muted-foreground">
                  -{rank.lapDeficit}周
                </span>
              ) : null}
            </>
          ) : rank.kind === "dnf" ? (
            <span className="font-mono text-xl font-bold text-flag">DNF</span>
          ) : (
            <span className="text-sm font-semibold text-muted-foreground">
              順位確認不可
            </span>
          )}
        </div>
      </div>
      <dl className="grid min-w-0 grid-cols-3 gap-1.5">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="min-w-0 rounded-lg border border-paper-line border-t-[3px] border-t-accent-bar bg-card px-2 py-1.5"
          >
            <dt className="truncate text-[11px] font-bold text-accent-bar">
              {stat.label}
            </dt>
            <dd className="whitespace-nowrap font-mono text-[15px] font-bold tabular-nums text-ink max-[359px]:text-[13px]">
              {stat.value}
            </dd>
            <dd className="truncate text-[10px] text-muted-foreground">
              {stat.detail}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
