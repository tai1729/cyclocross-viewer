import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { DATA_BASE_URL, fetchMeetById, fetchRaceResult } from "@/lib/dataSource";
import { getPositionLabel } from "@/lib/riderHistory";
import { getCategoryPodium } from "@/lib/meetSummary";
import { getEncodedMeetId } from "@/lib/seoMetadata";
import { serializeRaceUrlState } from "@/lib/urlState";

interface SummaryPageProps {
  params: Promise<{ meetId: string }>;
}

const getMeet = cache(fetchMeetById);

function raceHref(meetId: string, category: string, rider: string): string {
  return `/race/${encodeURIComponent(meetId)}?${serializeRaceUrlState({
    season: "", series: "", category, rider, compare: 2, fixed: [], tab: "rank", lap: null, unknownParams: [],
  })}`;
}

export async function generateMetadata({ params }: SummaryPageProps): Promise<Metadata> {
  const meet = await getMeet((await params).meetId);
  if (!meet) return { title: "大会が見つかりません", robots: { index: false, follow: true } };
  return {
    title: `${meet.meetName}の全カテゴリー上位3名`,
    description: `${meet.meetDate}開催の${meet.meetName}。全カテゴリーの上位3名をまとめて確認できます。`,
    alternates: { canonical: `/race/${getEncodedMeetId(meet.meetId)}/summary` },
  };
}

export default async function MeetSummaryPage({ params }: SummaryPageProps) {
  const meet = await getMeet((await params).meetId);
  if (!meet) notFound();
  const categories = [...meet.categories].sort((left, right) => left.order - right.order);
  const results = await Promise.allSettled(
    categories.map((category) =>
      fetchRaceResult(`${DATA_BASE_URL}/data/race-${encodeURIComponent(category.raceId)}.json`),
    ),
  );

  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-col gap-4 px-4 py-3 sm:px-6 xl:px-8">
      <Link
        href={`/race/${encodeURIComponent(meet.meetId)}`}
        className="inline-flex min-h-11 items-center self-start rounded-sm text-sm text-flag underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        ← 大会の結果とグラフ
      </Link>
      <div>
        <h1 className="break-words text-xl font-bold text-ink sm:text-2xl">{meet.meetName}</h1>
        <p className="text-sm text-muted-foreground">{meet.meetDate}・全{categories.length}カテゴリーの上位3名</p>
      </div>
      <ul className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {categories.map((category, index) => {
          const result = results[index];
          const summary = result.status === "fulfilled" ? getCategoryPodium(category, result.value) : null;
          return (
            <li key={category.raceId} className="min-w-0 rounded-xl border border-paper-line bg-card p-3">
              <h2 className="font-bold text-ink">
                <Link
                  href={raceHref(meet.meetId, category.raceId, "")}
                  className="flex min-h-11 items-center justify-between gap-2 rounded-sm outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <span className="min-w-0 break-words">{category.name}</span>
                  {summary ? <span className="shrink-0 text-xs font-normal text-muted-foreground">{summary.starters}名</span> : null}
                </Link>
              </h2>
              {summary === null ? (
                <p className="text-sm text-muted-foreground">結果を取得できませんでした。</p>
              ) : summary.podium.length === 0 ? (
                <p className="text-sm text-muted-foreground">順位のある選手がいません。</p>
              ) : (
                <ol className="divide-y divide-paper-line border-t border-paper-line">
                  {summary.podium.map((rider) => (
                    <li key={rider.riderId}>
                      <Link
                        href={raceHref(meet.meetId, category.raceId, rider.riderId)}
                        className="flex min-h-11 min-w-0 items-center gap-2 rounded-sm text-sm outline-none hover:bg-flag-soft focus-visible:ring-3 focus-visible:ring-ring/50"
                      >
                        <span className="shrink-0 font-mono text-muted-foreground tabular-nums">{getPositionLabel(rider)}</span>
                        <span className="min-w-0 break-words text-ink">{rider.name}</span>
                      </Link>
                    </li>
                  ))}
                </ol>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
