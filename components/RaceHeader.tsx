"use client";

import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import Link from "next/link";
import { getRaceFieldBreakdown } from "@/lib/raceFieldBreakdown";
import { cn } from "@/lib/utils";
import type { RaceResult } from "@/lib/types";
import {
  formatRaceUpdatedAt,
  getOfficialRaceResultUrl,
} from "@/lib/raceMetadata";

interface RaceHeaderProps {
  race: RaceResult;
  listHref: string;
  meetName: string;
  categorySelector: ReactNode;
  resultsAction?: ReactNode;
  shareAction?: ReactNode;
  /** 公式リザルトと同じ行に並べるリンク */
  links?: ReactNode;
  headerRef?: Ref<HTMLElement>;
}

export function RaceHeader({
  race,
  listHref,
  meetName,
  categorySelector,
  resultsAction,
  shareAction,
  links,
  headerRef,
}: RaceHeaderProps) {
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const [titleHidden, setTitleHidden] = useState(false);
  useEffect(() => {
    const title = titleRef.current;
    if (!title) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) setTitleHidden(!entry.isIntersecting && entry.boundingClientRect.top < 200);
    }, { rootMargin: "-90px 0px 0px" });
    observer.observe(title);
    return () => observer.disconnect();
  }, []);
  const officialResultUrl = getOfficialRaceResultUrl(race.raceId);

  return (
    <>
      <header
        ref={headerRef}
        data-race-header
        className="sticky top-0 z-20 -mx-4 flex min-w-0 flex-col gap-1.5 border-b border-border bg-background px-5 py-1.5 sm:-mx-6 sm:px-7 lg:-mx-1 lg:bg-background/95 lg:px-2 lg:backdrop-blur"
      >
        <div
          data-race-header-navigation
          className="flex min-w-0 items-start justify-between gap-3 text-sm"
        >
          <Link
            href={listHref}
            className="inline-flex min-h-11 shrink-0 items-center rounded-sm text-flag underline outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:min-h-8 pointer-coarse:min-h-11"
          >
            ← 大会一覧
          </Link>
          <span
            aria-hidden={!titleHidden}
            className={cn(
              "max-[359px]:hidden min-w-0 flex-1 self-center truncate text-right text-muted-foreground",
              !titleHidden && "invisible",
            )}
          >
            {meetName}
          </span>
        </div>
        <div data-race-header-category className="min-w-0">
          {categorySelector}
        </div>
      </header>
      <div className="flex min-w-0 flex-col gap-1.5 px-1 py-1.5">
        <div className="flex min-w-0 items-start gap-2">
          <h1 ref={titleRef} className="min-w-0 flex-1 break-words text-sm font-semibold text-foreground sm:truncate sm:text-base">
            {race.raceName}
          </h1>
          {shareAction ? <div className="shrink-0">{shareAction}</div> : null}
        </div>
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
          <span className="flex min-w-0 items-center gap-2">
            <span className="rounded-md bg-secondary px-2 py-0.5 font-mono text-xs font-bold tracking-wide text-secondary-foreground">
              {race.category}
            </span>
            <span className="max-[359px]:hidden text-xs text-muted-foreground">
              {race.riders.length}名（{getRaceFieldBreakdown(race.riders)}）
            </span>
          </span>
          {resultsAction ? (
            <div className="shrink-0">{resultsAction}</div>
          ) : null}
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="max-[359px]:hidden min-w-0 break-words">
            データ更新: {formatRaceUpdatedAt(race.updatedAt)}
          </span>
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 empty:hidden">
            {officialResultUrl ? (
              <a
                href={officialResultUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`公式リザルト（${race.category}・新しいタブで開く）`}
                className="inline-flex min-h-11 items-center rounded-sm text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 sm:min-h-8 pointer-coarse:min-h-11"
              >
                公式リザルト <span aria-hidden="true">↗</span>
              </a>
            ) : null}
            {links}
          </div>
        </div>
      </div>
    </>
  );
}
