"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Disclosure } from "@/components/Disclosure";
import { FavoriteButton } from "@/components/FavoriteButton";
import { RankPercentTrend } from "@/components/RankPercentTrend";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useRaces } from "@/hooks/useRaces";
import { useRiderLookup } from "@/hooks/useRiderLookup";
import { formatGapSec } from "@/lib/dataTransform";
import { splitOfficialPositionLabel } from "@/lib/officialPositionLabel";
import type { RiderDiscoveryMatch } from "@/lib/riderDiscovery";
import { buildHeadToHead, buildRiderHistory, type HeadToHead } from "@/lib/riderHistory";
import { appearanceHref } from "@/lib/riderLinks";
import { normalizeSearchText } from "@/lib/search";
import { cn } from "@/lib/utils";

const OPPONENT_PAGE_SIZE = 10;
const FOCUS = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

function LoadingBlock({ label }: { label: string }) {
  return (
    <div role="status" className="flex flex-col gap-2">
      <span className="text-sm text-muted-foreground">{label}</span>
      <Skeleton className="h-40 w-full motion-reduce:animate-none" />
    </div>
  );
}

function Opponent({ riderId, entry }: { riderId: string; entry: HeadToHead }) {
  return (
    <Disclosure
      summary={
        <>
          <span className="min-w-0 break-words text-sm">{entry.name}</span>
          <span className="shrink-0 text-right text-xs tabular-nums text-muted-foreground">
            <span className="font-semibold text-foreground">{entry.wins}勝{entry.losses}敗</span>
            <span className="block">{entry.meetings.length}レース</span>
          </span>
        </>
      }
      contentClassName="p-3"
    >
      <ul className="flex flex-col gap-2 text-xs">
        {entry.meetings.map((meeting) => (
          <li key={meeting.appearance.raceId} className="min-w-0">
            <Link
              href={appearanceHref(riderId, meeting.appearance)}
              className={cn("block min-h-11 rounded-sm hover:underline", FOCUS)}
            >
              <span className="block break-words text-ink">{meeting.appearance.meetName}</span>
              <span className="text-muted-foreground tabular-nums">
                {meeting.appearance.meetDate}・{meeting.appearance.categoryName}・自分 {meeting.ownLabel} / 相手 {meeting.opponentLabel}
                {meeting.gapSec === null ? "" : `・差 ${formatGapSec(meeting.gapSec)}`}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Link
        href={`/rider/${encodeURIComponent(entry.riderId)}`}
        className={cn("mt-1 inline-flex min-h-11 items-center rounded-sm text-xs text-flag underline underline-offset-4", FOCUS)}
      >
        {entry.name} の全成績
      </Link>
    </Disclosure>
  );
}

/** 公式表記「32 (80%Out)」も「32位」と注記に分け、ほかのレースと見た目を揃える。 */
function PositionText({ label }: { label: string }) {
  const { position, note } = splitOfficialPositionLabel(label);
  if (position === null || note?.startsWith("位")) return <>{label}</>;
  return (
    <>
      {position}位
      {note ? <span className="block text-xs font-medium text-muted-foreground">{note}</span> : null}
    </>
  );
}

function ProfileBody({ rider }: { rider: RiderDiscoveryMatch }) {
  const seasons = useMemo(
    () => [...new Set(rider.appearances.map(({ season }) => season))],
    [rider],
  );
  // null は全シーズン
  const [season, setSeason] = useState<string | null>(seasons[0] ?? null);
  const [opponentQuery, setOpponentQuery] = useState("");
  const [opponentCount, setOpponentCount] = useState(OPPONENT_PAGE_SIZE);
  const appearances = useMemo(
    () => rider.appearances.filter((appearance) => season === null || appearance.season === season),
    [rider, season],
  );
  const raceIds = useMemo(() => appearances.map(({ raceId }) => raceId), [appearances]);
  const { races, failedCount, isLoading, retry } = useRaces(raceIds);
  const history = useMemo(
    () => buildRiderHistory(rider.riderId, appearances, races),
    [appearances, races, rider.riderId],
  );
  const opponents = useMemo(
    () => buildHeadToHead(rider.riderId, appearances, races),
    [appearances, races, rider.riderId],
  );
  const normalizedQuery = normalizeSearchText(opponentQuery);
  const matchedOpponents = opponents.filter(
    ({ name, riderId }) =>
      normalizeSearchText(name).includes(normalizedQuery) ||
      normalizeSearchText(riderId).includes(normalizedQuery),
  );

  return (
    <>
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="break-words text-2xl font-bold text-ink">{rider.name || "名前未登録"}</h1>
        <p className="font-mono text-sm break-all text-muted-foreground">{rider.riderId}</p>
        <p className="text-sm text-muted-foreground">
          通算{rider.totalAppearances}レース・{seasons.length}シーズン
        </p>
        <FavoriteButton riderId={rider.riderId} name={rider.name} />
      </div>

      <div role="group" aria-label="シーズン" className="flex flex-wrap gap-2">
        {[...seasons, null].map((value) => (
          <button
            key={value ?? "all"}
            type="button"
            aria-pressed={season === value}
            onClick={() => {
              setSeason(value);
              setOpponentCount(OPPONENT_PAGE_SIZE);
            }}
            className={cn(
              "min-h-11 rounded-full border px-3 text-xs font-bold tabular-nums",
              FOCUS,
              season === value ? "border-ink bg-ink text-white" : "border-border bg-card hover:bg-muted",
            )}
          >
            {value ?? "全シーズン"}
          </button>
        ))}
      </div>

      {failedCount > 0 ? (
        <Alert variant="destructive">
          <AlertTitle>{failedCount}レースを読み込めませんでした</AlertTitle>
          <AlertDescription className="flex flex-col items-start gap-2">
            <span>下の順位%と対戦には含まれていません。</span>
            <Button type="button" variant="outline" className="min-h-11" onClick={retry}>再試行</Button>
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card className="min-w-0">
          <CardHeader><CardTitle><h2>出場レースと順位%の推移</h2></CardTitle></CardHeader>
          <CardContent className="flex min-w-0 flex-col gap-3">
            {isLoading ? <LoadingBlock label={`${appearances.length}レースの結果を読み込み中…`} /> : <RankPercentTrend rows={history} />}
            <ul className="divide-y divide-paper-line border-t border-paper-line">
              {history.map(({ appearance, positionLabel, starters, rankPercent }) => (
                <li key={appearance.raceId}>
                  <Link
                    href={appearanceHref(rider.riderId, appearance)}
                    className={cn("flex min-h-14 min-w-0 items-center gap-3 px-1 py-2 text-sm hover:bg-flag-soft", FOCUS)}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block break-words font-medium text-ink">{appearance.meetName}</span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {appearance.meetDate}・{appearance.categoryName}
                      </span>
                    </span>
                    <span className="max-w-28 shrink-0 text-right text-xs tabular-nums">
                      <span className="block text-sm font-bold">{isLoading ? "…" : positionLabel ? <PositionText label={positionLabel} /> : "—"}</span>
                      {starters === null ? null : (
                        <span className="text-muted-foreground">
                          {rankPercent === null ? "" : `${rankPercent}%・`}{starters}名
                        </span>
                      )}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            {rider.totalAppearances > rider.appearances.length ? (
              <p className="text-xs text-muted-foreground">新しい{rider.appearances.length}レースまで表示しています。</p>
            ) : null}
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader><CardTitle><h2>同じレースを走った選手との対戦</h2></CardTitle></CardHeader>
          <CardContent className="flex min-w-0 flex-col gap-2">
            <p className="text-xs text-muted-foreground">
              {season ?? "全シーズン"}の集計です。どちらかがDNFのレースは勝敗に数えません。
            </p>
            {isLoading ? (
              <LoadingBlock label="対戦を集計中…" />
            ) : (
              <>
                <label className="flex flex-col gap-1 text-xs font-medium">
                  相手を選手名で絞り込む
                  <input
                    value={opponentQuery}
                    placeholder="例: 山田"
                    onChange={(event) => setOpponentQuery(event.target.value)}
                    className={cn("min-h-11 rounded-lg border border-input bg-background px-3 text-base font-normal sm:text-sm", FOCUS)}
                  />
                </label>
                {matchedOpponents.length === 0 ? (
                  <p className="py-3 text-sm text-muted-foreground">該当する選手がいません。</p>
                ) : null}
                {matchedOpponents.slice(0, opponentCount).map((entry) => (
                  <Opponent key={entry.riderId} riderId={rider.riderId} entry={entry} />
                ))}
                {matchedOpponents.length > opponentCount ? (
                  <Button type="button" variant="outline" className="min-h-11" onClick={() => setOpponentCount(opponentCount + OPPONENT_PAGE_SIZE)}>
                    さらに表示（残り {matchedOpponents.length - opponentCount} 名）
                  </Button>
                ) : null}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

export function RiderProfile({ riderId }: { riderId: string }) {
  const { status, riders, retry } = useRiderLookup([riderId]);
  if (status === "loading") return <LoadingBlock label="選手の出場記録を読み込み中…" />;
  if (status === "error") {
    return (
      <Alert variant="destructive">
        <AlertTitle>選手の出場記録を取得できませんでした</AlertTitle>
        <AlertDescription className="flex flex-col items-start gap-3">
          <span>接続を確認して再試行してください。</span>
          <Button type="button" variant="outline" className="min-h-11" onClick={retry}>再試行</Button>
        </AlertDescription>
      </Alert>
    );
  }
  const rider = riders[0];
  if (!rider) {
    return (
      <Alert>
        <AlertTitle>選手が見つかりませんでした</AlertTitle>
        <AlertDescription>AJOCCコード「{riderId}」の出場記録はありません。</AlertDescription>
      </Alert>
    );
  }
  return <ProfileBody key={rider.riderId} rider={rider} />;
}
