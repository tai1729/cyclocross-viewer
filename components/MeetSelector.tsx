"use client";

import Link from "next/link";
import {
  Fragment,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type Ref,
} from "react";
import { sortSeriesOptions } from "@/lib/seriesOrder";
import type { MeetEntry, SiteMetadata } from "@/lib/types";
import { formatRaceUpdatedAt } from "@/lib/raceMetadata";
import { Card } from "@/components/ui/card";
import { CopyFilterLink } from "@/components/CopyFilterLink";
import { useHomeScrollRestore } from "@/hooks/useHomeScrollRestore";
import { readHomeView, writeHomeView } from "@/lib/homeViewStorage";
import { formatMeetName } from "@/lib/meetName";
import { browserStorage } from "@/lib/raceViewStorage";
import { normalizeSearchText } from "@/lib/search";
import { cn } from "@/lib/utils";
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  normalizeHomeUrlState,
  parseHomeUrlState,
  serializeHomeUrlState,
} from "@/lib/urlState";
import { setCurrentViewQuery } from "@/lib/currentViewQuery";
import {
  formatMeetDateParts,
  getVisibleMeetCount,
  formatMeetMonth,
  HOME_MEET_PAGE_SIZE,
  isNewMeet,
  syncHomePaging,
  type HomePaging,
} from "@/lib/homeMeetList";
import {
  HOME_FILTER_CHANGE_EVENT,
  parseHomeFilter,
  readHomeFilterRaw,
  writeHomeFilter,
} from "@/lib/homeFilterStorage";

interface MeetSelectorProps {
  meets: MeetEntry[];
  siteMetadata: SiteMetadata | null;
  sidePanel?: ReactNode;
  /** 選手検索の結果を出す場所（PC） */
  resultsSlotRef?: Ref<HTMLDivElement>;
}

function subscribeHomeFilter(onChange: () => void): () => void {
  window.addEventListener(HOME_FILTER_CHANGE_EVENT, onChange);
  return () => window.removeEventListener(HOME_FILTER_CHANGE_EVENT, onChange);
}

function sessionStorageOrNull(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function saveHomeFilter(value: { season: string; series: string }): void {
  writeHomeFilter(sessionStorageOrNull(), value);
  window.dispatchEvent(new Event(HOME_FILTER_CHANGE_EVENT));
}

/** 狭い画面では「すべての」を省き、選択欄の文字が切れないようにする。 */
function AllLabel({ name }: { name: string }) {
  return (
    <span>
      <span className="sr-only lg:not-sr-only">すべての</span>
      {name}
    </span>
  );
}

export function MeetSelector({
  meets,
  siteMetadata,
  sidePanel,
  resultsSlotRef,
}: MeetSelectorProps) {
  const seasons = useMemo(
    () => [...new Set(meets.map((meet) => meet.season))].sort().reverse(),
    [meets],
  );
  const storedFilterRaw = useSyncExternalStore(
    subscribeHomeFilter,
    () => readHomeFilterRaw(sessionStorageOrNull()),
    () => null,
  );
  const normalizedFilter = useMemo(() => {
    const stored = parseHomeFilter(storedFilterRaw);
    return normalizeHomeUrlState(
      {
        season: stored?.season ?? "",
        series: stored?.series ?? "",
        unknownParams: [],
      },
      meets,
    );
  }, [meets, storedFilterRaw]);
  const season = normalizedFilter.season;
  const series = normalizedFilter.series;

  useEffect(() => {
    if (!window.location.search) return;
    const linked = parseHomeUrlState(window.location.search);
    if (linked.season || linked.series) {
      saveHomeFilter({ season: linked.season, series: linked.series });
    }
    window.history.replaceState(null, "", window.location.pathname);
  }, []);

  useEffect(() => {
    setCurrentViewQuery(
      serializeHomeUrlState({ season, series, unknownParams: [] }),
    );
    return () => setCurrentViewQuery("");
  }, [season, series]);

  const filteredBySeason = season
    ? meets.filter((meet) => meet.season === season)
    : meets;
  const seriesOptions = useMemo(
    () =>
      sortSeriesOptions([
        ...new Set(filteredBySeason.map((meet) => meet.series).filter(Boolean)),
      ]),
    [filteredBySeason],
  );
  const [initialView] = useState(() => readHomeView(browserStorage("sessionStorage")));
  const [now] = useState(() => Date.now());
  const [nameQuery, setNameQuery] = useState(initialView.nameQuery);
  const normalizedNameQuery = normalizeSearchText(nameQuery);
  const filtered = filteredBySeason
    .filter(
      (meet) =>
        (!series || meet.series === series) &&
        normalizeSearchText(meet.meetName).includes(normalizedNameQuery),
    )
    .sort((a, b) => b.meetDate.localeCompare(a.meetDate));
  const filterKey = `${season}|${series}|${normalizedNameQuery}`;
  const [paging, setPaging] = useState<HomePaging>(
    initialView.paging ?? { key: filterKey, count: HOME_MEET_PAGE_SIZE },
  );
  // 絞り込みが変わったら描画中に 40 件へ戻す（effect では setState しない）
  const syncedPaging = syncHomePaging(paging, filterKey);
  if (syncedPaging !== paging) setPaging(syncedPaging);
  const requestedCount = syncedPaging.count;
  const { shown, remaining } = getVisibleMeetCount(
    filtered.length,
    requestedCount,
  );
  const visibleMeets = filtered.slice(0, shown);

  useHomeScrollRestore();
  useEffect(() => {
    writeHomeView(browserStorage("sessionStorage"), { nameQuery, paging: syncedPaging, scrollY: null });
  }, [nameQuery, syncedPaging]);

  function rememberScroll() {
    writeHomeView(browserStorage("sessionStorage"), {
      nameQuery,
      paging: syncedPaging,
      scrollY: window.scrollY,
    });
  }

  function showMore() {
    setPaging({ key: filterKey, count: requestedCount + HOME_MEET_PAGE_SIZE });
  }

  const updatedAt = formatRaceUpdatedAt(siteMetadata?.updatedAt);
  const seasonItems = [
    { label: "すべてのシーズン", value: null },
    ...seasons.map((value) => ({ label: value, value })),
  ];
  const seriesItems = [
    { label: "すべてのシリーズ", value: null },
    ...seriesOptions.map((value) => ({ label: value, value })),
  ];

  function updateFilter(patch: { season?: string; series?: string }) {
    const next = normalizeHomeUrlState(
      {
        season: patch.season ?? season,
        series: patch.series ?? series,
        unknownParams: [],
      },
      meets,
    );
    if (next.season === season && next.series === series) return;
    saveHomeFilter({ season: next.season, series: next.series });
  }

  function changeSeason(value: string) {
    updateFilter({ season: value });
  }

  return (
    <section
      aria-labelledby="meet-list-heading"
      className="flex flex-col gap-3 lg:grid lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start lg:gap-4"
    >
      <h2 id="meet-list-heading" className="sr-only">大会を選ぶ</h2>
      <div className="contents lg:sticky lg:top-4 lg:flex lg:p-px lg:max-h-[calc(100dvh-2rem)] lg:flex-col lg:gap-3 lg:overflow-y-auto lg:overscroll-contain">
        <div
          data-home-filter-bar
          className="sticky top-0 z-10 -mx-4 border-b border-paper-line bg-background/95 px-4 py-2 backdrop-blur sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:rounded-xl lg:border lg:bg-card lg:p-3 lg:backdrop-blur-none"
        >
          <FieldGroup className="flex-row gap-2 lg:flex-col lg:gap-3">
            <Field className="w-auto gap-1 lg:w-full">
              <FieldLabel htmlFor="season-filter" className="sr-only lg:not-sr-only">
                シーズン
              </FieldLabel>
              <Select
                items={seasonItems}
                value={season || null}
                onValueChange={(value) => changeSeason(value ?? "")}
              >
                <SelectTrigger
                  id="season-filter"
                  className={cn(
                    "min-h-11 w-auto max-w-[11rem] rounded-full px-3.5 text-xs font-semibold lg:w-full lg:max-w-none lg:rounded-lg lg:text-sm lg:font-normal",
                    season && "border-transparent bg-flag-soft text-flag lg:border-input lg:bg-transparent lg:text-foreground",
                  )}
                >
                  <SelectValue>
                    {(value: string | null) => value ?? <AllLabel name="シーズン" />}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value={null}>すべてのシーズン</SelectItem>
                    {seasons.map((value) => (
                      <SelectItem key={value} value={value}>
                        {value}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field className="w-auto min-w-0 gap-1 lg:w-full">
              <FieldLabel htmlFor="series-filter" className="sr-only lg:not-sr-only">
                シリーズ
              </FieldLabel>
              <Select
                items={seriesItems}
                value={series || null}
                onValueChange={(value) => updateFilter({ series: value ?? "" })}
              >
                <SelectTrigger
                  id="series-filter"
                  className={cn(
                    "min-h-11 w-auto max-w-[11rem] rounded-full px-3.5 text-xs font-semibold lg:w-full lg:max-w-none lg:rounded-lg lg:text-sm lg:font-normal",
                    series && "border-transparent bg-flag-soft text-flag lg:border-input lg:bg-transparent lg:text-foreground",
                  )}
                >
                  <SelectValue>
                    {(value: string | null) => value ?? <AllLabel name="シリーズ" />}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value={null}>すべてのシリーズ</SelectItem>
                    {seriesOptions.map((value) => (
                      <SelectItem key={value} value={value}>
                        {value}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            {seasons[0] && season !== seasons[0] ? (
              <button
                type="button"
                onClick={() => changeSeason(seasons[0])}
                className="min-h-11 shrink-0 rounded-full border border-border bg-card px-3.5 text-xs font-semibold outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 lg:rounded-lg lg:text-sm"
              >
                今季
              </button>
            ) : null}
          </FieldGroup>
          <label className="mt-2 block text-sm font-medium lg:mt-3">
            <span className="sr-only lg:not-sr-only">大会名</span>
            <input
              type="search"
              value={nameQuery}
              onChange={(event) => setNameQuery(event.target.value)}
              placeholder="大会名で絞り込む（例: マキノ）"
              className="min-h-11 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-base font-normal outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:text-sm lg:mt-1"
            />
          </label>
        </div>
        {sidePanel}
      </div>

      <div
        className="min-w-0"
        onClickCapture={(event) => {
          if (event.target instanceof Element && event.target.closest('a[href^="/r"]')) rememberScroll();
        }}
      >
      <div ref={resultsSlotRef} />
      <Card className="min-w-0 gap-0 py-0">
        <div className="flex items-baseline justify-between gap-3 border-b border-paper-line px-4 py-2.5 text-sm text-muted-foreground">
          <span className="shrink-0">
            <span className="font-semibold text-ink tabular-nums">
              {filtered.length}
            </span>{" "}
            大会<span className="hidden lg:inline">（新しい順）</span>
          </span>
          <span className="text-xs">
            {filtered.length > 0 ? (
              <span className="hidden tabular-nums lg:inline">1〜{shown}件・</span>
            ) : null}
            データ更新: {updatedAt.replace(/ JST$/, "")}
            {updatedAt.endsWith(" JST") ? <span className="max-[374px]:hidden"> JST</span> : null}
          </span>
        </div>
        {season || series ? (
          <div className="border-b border-paper-line px-4 text-muted-foreground">
            <CopyFilterLink key={filterKey} season={season} series={series} />
          </div>
        ) : null}
        {filtered.length > 0 ? (
          <ul className="divide-y divide-paper-line">
            {visibleMeets.map((meet, index) => {
              const month = formatMeetMonth(meet.meetDate);
              const startsMonth =
                index === 0 || month !== formatMeetMonth(visibleMeets[index - 1].meetDate);
              const dateParts = formatMeetDateParts(meet.meetDate);
              return (
                <Fragment key={meet.meetId}>
                {startsMonth ? (
                  <li className="bg-muted/60 px-4 py-1.5">
                    <h3 className="text-xs font-semibold text-foreground">{month}</h3>
                  </li>
                ) : null}
                <li>
                  <Link
                    href={`/race/${encodeURIComponent(meet.meetId)}`}
                    className="flex min-h-14 min-w-0 scroll-mt-20 items-center gap-3 px-3 py-2.5 text-sm outline-none transition-colors hover:bg-flag-soft focus-visible:bg-flag-soft focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring active:bg-flag-soft lg:grid lg:grid-cols-[6.5rem_auto_minmax(0,1fr)_auto_1rem] lg:px-4"
                  >
                    <time
                      dateTime={meet.meetDate}
                      className="w-12 shrink-0 border-r border-paper-line pr-2 text-center lg:hidden"
                    >
                      {dateParts ? (
                        <>
                          <span className="block font-mono text-[15px] leading-tight font-bold text-ink tabular-nums">
                            {dateParts.monthDay}
                          </span>
                          <span className="block text-[10px] text-muted-foreground">
                            {dateParts.yearWeekday}
                          </span>
                        </>
                      ) : (
                        <span className="block font-mono text-xs break-all text-muted-foreground">
                          {meet.meetDate || "—"}
                        </span>
                      )}
                    </time>
                    <span className="hidden font-mono text-muted-foreground tabular-nums lg:inline">
                      {meet.meetDate || "—"}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5 lg:contents">
                      <span className="inline-block max-w-full truncate rounded border border-accent-bar px-1 text-[10px] leading-4 font-semibold text-accent-bar lg:justify-self-start">
                        {meet.series || "—"}
                      </span>
                      <span className="min-w-0 break-words font-semibold text-ink lg:truncate">
                        {formatMeetName(meet.meetName)}
                      </span>
                      <span className="text-xs text-muted-foreground lg:whitespace-nowrap">
                        {isNewMeet(meet.meetDate, now) ? (
                          <span className="mr-2 font-semibold text-flag">新着</span>
                        ) : null}
                        {meet.categories.length}カテゴリー
                      </span>
                    </span>
                    <span aria-hidden="true" className="ml-auto text-lg text-paper-line lg:ml-0">
                      ›
                    </span>
                  </Link>
                </li>
                </Fragment>
              );
            })}
          </ul>
        ) : (
          <p className="px-3 py-8 text-center text-sm text-muted-foreground">
            条件に一致する大会がありません。
          </p>
        )}
        {remaining > 0 ? (
          <div className="border-t border-paper-line p-3">
            <button
              type="button"
              onClick={showMore}
              className="min-h-11 w-full rounded-lg border border-border bg-card text-sm font-semibold text-foreground outline-none transition-colors hover:bg-muted active:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              さらに表示（残り {remaining} 件）
            </button>
          </div>
        ) : null}
      </Card>
      </div>
    </section>
  );
}
