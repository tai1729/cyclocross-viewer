"use client";

import Link from "next/link";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { sortSeriesOptions } from "@/lib/seriesOrder";
import type { MeetEntry, SiteMetadata } from "@/lib/types";
import { formatRaceUpdatedAt } from "@/lib/raceMetadata";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Field,
  FieldDescription,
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
  HOME_FILTER_CHANGE_EVENT,
  parseHomeFilter,
  readHomeFilterRaw,
  writeHomeFilter,
} from "@/lib/homeFilterStorage";

interface MeetSelectorProps {
  meets: MeetEntry[];
  siteMetadata: SiteMetadata | null;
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

export function MeetSelector({ meets, siteMetadata }: MeetSelectorProps) {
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
  const filtered = filteredBySeason
    .filter((meet) => !series || meet.series === series)
    .sort((a, b) => b.meetDate.localeCompare(a.meetDate));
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
    <section className="flex flex-col gap-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-flag">
          AJOCC results
        </p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-ink">大会を選ぶ</h2>
        <p className="mt-1 text-sm text-muted-foreground">シーズンとシリーズから大会を絞り込み、大会を選ぶと分析を始められます。</p>
        <p className="mt-2 text-xs text-muted-foreground">
          データ更新: {formatRaceUpdatedAt(siteMetadata?.updatedAt)}
        </p>
      </div>

      <Card size="sm">
        <CardContent>
          <FieldGroup className="sm:flex-row">
            <Field>
              <FieldLabel htmlFor="season-filter">シーズン</FieldLabel>
              <Select
                items={seasonItems}
                value={season || null}
                onValueChange={(value) => changeSeason(value ?? "")}
              >
                <SelectTrigger
                  id="season-filter"
                  aria-describedby="season-filter-description"
                  className="min-h-11 w-full sm:min-h-8"
                >
                  <SelectValue />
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
              <FieldDescription id="season-filter-description">
                大会のシーズンを絞り込みます。
              </FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="series-filter">シリーズ</FieldLabel>
              <Select
                items={seriesItems}
                value={series || null}
                onValueChange={(value) => updateFilter({ series: value ?? "" })}
              >
                <SelectTrigger
                  id="series-filter"
                  aria-describedby="series-filter-description"
                  className="min-h-11 w-full sm:min-h-8"
                >
                  <SelectValue />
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
              <FieldDescription id="series-filter-description">
                選択中シーズン内のシリーズを絞り込みます。
              </FieldDescription>
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b">
          <span className="text-sm text-muted-foreground">
            {filtered.length}大会
          </span>
        </CardHeader>
        {filtered.length > 0 ? (
          <div className="divide-y divide-paper-line">
            {filtered.map((meet) => (
              <Link
                key={meet.meetId}
                href={`/race/${encodeURIComponent(meet.meetId)}`}
                className="flex min-w-0 flex-col gap-1 px-3 py-3 text-sm transition-colors hover:bg-flag-soft focus-visible:bg-flag-soft focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring sm:grid sm:grid-cols-[8rem_7rem_minmax(0,1fr)] sm:gap-2"
              >
                <span className="flex min-w-0 items-center gap-3 sm:contents">
                  <time
                    dateTime={meet.meetDate}
                    className="font-mono text-muted-foreground"
                  >
                    {meet.meetDate}
                  </time>
                  <span className="text-flag">{meet.series || "—"}</span>
                </span>
                <span className="min-w-0 break-words font-medium text-ink sm:truncate">
                  {meet.meetName}
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="px-3 py-8 text-center text-sm text-muted-foreground">
            条件に一致する大会がありません。
          </p>
        )}
      </Card>
    </section>
  );
}
