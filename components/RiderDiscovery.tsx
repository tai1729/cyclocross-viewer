"use client";

import Link from "next/link";
import { Search } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  countUnicodeCodePoints,
  normalizeRiderDiscoveryQuery,
  type RiderDiscoveryAppearance,
  type RiderDiscoveryMatch,
  type RiderDiscoveryResponse,
} from "@/lib/riderDiscovery";
import { serializeRaceUrlState } from "@/lib/urlState";
import {
  getCollapsedDiscoveryStatus,
  getDiscoveryCoverageNote,
  getDiscoveryResultSummary,
  type RiderDiscoveryState,
} from "@/lib/riderDiscoveryStatus";

type DiscoveryState = RiderDiscoveryState;

function appearanceHref(match: RiderDiscoveryMatch, appearance: RiderDiscoveryAppearance): string {
  const query = serializeRaceUrlState({
    season: appearance.season,
    series: appearance.series,
    category: appearance.categoryId,
    rider: match.riderId,
    compare: 2,
    fixed: [],
    tab: "rank",
    lap: null,
    unknownParams: [],
  });
  return `/race/${encodeURIComponent(appearance.meetId)}?${query}`;
}

function isResponse(value: unknown): value is RiderDiscoveryResponse {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const candidate = value as Record<string, unknown>;
  return (candidate.status === "complete" || candidate.status === "partial") &&
    typeof candidate.query === "string" &&
    Array.isArray(candidate.results) &&
    typeof candidate.scannedSources === "number" &&
    typeof candidate.failedSources === "number" &&
    typeof candidate.totalSources === "number";
}

export function RiderDiscovery() {
  const [expanded, setExpanded] = useState(false);
  const panelId = `rider-discovery-${useId().replaceAll(":", "")}`;
  const [query, setQuery] = useState("");
  const [state, setState] = useState<DiscoveryState>("idle");
  const [response, setResponse] = useState<RiderDiscoveryResponse | null>(null);

  async function search(): Promise<void> {
    const normalized = normalizeRiderDiscoveryQuery(query);
    if (countUnicodeCodePoints(normalized) < 2) {
      setResponse(null);
      setState("fatal");
      return;
    }
    setState("loading");
    setResponse(null);
    try {
      const result = await fetch(`/api/riders/search?q=${encodeURIComponent(query)}`);
      const body: unknown = await result.json().catch(() => null);
      if (!result.ok) {
        setState(result.status === 503 ? "retryable" : "fatal");
        return;
      }
      if (!isResponse(body)) {
        setState("fatal");
        return;
      }
      setResponse(body);
      setState(body.status === "partial" ? "partial" : body.results.length ? "complete" : "empty");
    } catch {
      setState("retryable");
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    void search();
  }

  const totalMatches = response ? (response.totalMatches ?? response.results.length) : 0;
  const collapsedStatus = getCollapsedDiscoveryStatus(state, totalMatches);
  const coverageNote =
    response && (state === "complete" || state === "empty")
      ? getDiscoveryCoverageNote(response.failedSources, response.totalSources)
      : null;

  return (
    <div className="min-w-0">
    <button
      type="button"
      aria-expanded={expanded}
      aria-controls={panelId}
      onClick={() => setExpanded((value) => !value)}
      className="flex min-h-11 w-full items-center gap-2 rounded-xl border border-dashed border-paper-line bg-card px-3 text-left text-sm text-muted-foreground outline-none transition-colors hover:bg-muted active:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 lg:hidden"
    >
      <Search aria-hidden="true" className="size-4 shrink-0" />
      <span className="min-w-0 flex-1">
        選手名から探す
        <span className={!expanded && collapsedStatus ? "hidden" : undefined}>
          （大会をまたいで検索）
        </span>
      </span>
      {!expanded && collapsedStatus ? (
        <span
          data-rider-discovery-collapsed-status
          className="shrink-0 rounded-full bg-flag-soft px-2 py-0.5 text-xs font-semibold text-flag"
        >
          {collapsedStatus}
        </span>
      ) : null}
      <span aria-hidden="true">{expanded ? "▴" : "▾"}</span>
    </button>
    <span aria-live="polite" className="sr-only lg:hidden">
      {expanded ? "" : (collapsedStatus ?? "")}
    </span>
    <Card
      id={panelId}
      data-rider-discovery-state={state}
      className={`min-w-0 ${expanded ? "mt-2 block lg:mt-0" : "hidden lg:block"}`}
    >
      <CardHeader className="border-b">
        <CardTitle>選手から探す</CardTitle>
        <CardDescription>大会やカテゴリーをまたいで、選手名またはAJOCCコードから探します。</CardDescription>
      </CardHeader>
      <CardContent className="min-w-0">
        <form onSubmit={handleSubmit} className="flex min-w-0 flex-col gap-3 sm:items-start">
          <Field className="min-w-0 flex-1">
            <FieldLabel htmlFor="rider-discovery-query">選手名またはAJOCCコード</FieldLabel>
            <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
              <input id="rider-discovery-query" name="q" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="2文字以上" className="min-h-11 w-full min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" disabled={state === "loading"} />
              <Button type="submit" className="min-h-11 w-full sm:w-auto" disabled={state === "loading"}>{state === "loading" ? "検索中…" : "検索"}</Button>
            </div>
            <FieldDescription>空白や大文字小文字を整えて検索します。</FieldDescription>
          </Field>
        </form>
        <div aria-live="polite" className="mt-4 min-w-0">
          {state === "idle" && <p data-discovery-status="idle" className="text-sm text-muted-foreground">検索語を入力して検索してください。</p>}
          {state === "loading" && <p data-discovery-status="loading" className="text-sm text-muted-foreground">選手データを確認しています…</p>}
          {state === "fatal" && <Alert variant="destructive" data-discovery-status="fatal"><AlertTitle>検索できません</AlertTitle><AlertDescription>検索語は2文字以上で入力するか、検索条件を確認してください。</AlertDescription></Alert>}
          {state === "retryable" && <Alert variant="destructive" data-discovery-status="retryable"><AlertTitle>検索を完了できません</AlertTitle><AlertDescription className="flex flex-col items-start gap-3"><span>選手データを取得できませんでした。再試行してください。</span><Button type="button" variant="outline" className="min-h-11" onClick={() => void search()}>再試行</Button></AlertDescription></Alert>}
          {state === "partial" && response && <div data-discovery-status="partial" className="flex min-w-0 flex-col gap-3"><Alert><AlertTitle>一部のデータで検索しました</AlertTitle><AlertDescription className="flex flex-col items-start gap-3"><span>確認できないデータがあるため、結果は不完全です。選手が存在しないとは限りません。</span><Button type="button" variant="outline" className="min-h-11" onClick={() => void search()}>再試行</Button></AlertDescription></Alert>{response.results.length ? <DiscoveryResults response={response} /> : <p className="text-sm text-muted-foreground">一致する選手は確認できたデータにはありませんでした。</p>}</div>}
          {state === "complete" && response && <div data-discovery-status="complete"><p className="text-sm text-muted-foreground">{getDiscoveryResultSummary(response.results.length, totalMatches)}</p><DiscoveryResults response={response} /></div>}
          {state === "empty" && <p data-discovery-status="empty" className="text-sm text-muted-foreground">一致する選手が見つかりませんでした。検索条件を変えてお試しください。</p>}
          {coverageNote && <p data-discovery-coverage className="mt-3 text-xs text-muted-foreground">{coverageNote}</p>}
        </div>
      </CardContent>
    </Card>
    </div>
  );
}

export interface SeasonAppearances {
  season: string;
  appearances: RiderDiscoveryAppearance[];
}

/** 新しい順に並んだ出場レースを、出てきた順（＝新しいシーズン順）にシーズンごとにまとめる。 */
export function groupAppearancesBySeason(appearances: readonly RiderDiscoveryAppearance[]): SeasonAppearances[] {
  const groups: SeasonAppearances[] = [];
  for (const appearance of appearances) {
    const last = groups.at(-1);
    const existing = last?.season === appearance.season ? last : groups.find(({ season }) => season === appearance.season);
    if (existing) existing.appearances.push(appearance);
    else groups.push({ season: appearance.season, appearances: [appearance] });
  }
  return groups;
}

export function DiscoveryResults({ response }: { response: RiderDiscoveryResponse }) {
  const singleResult = response.results.length === 1;
  const [openIds, setOpenIds] = useState<ReadonlySet<string>>(() => new Set());
  const [openSeasons, setOpenSeasons] = useState<ReadonlyMap<string, ReadonlySet<string>>>(() => new Map());

  function toggleSeason(riderId: string, season: string, currentlyOpen: ReadonlySet<string>) {
    setOpenSeasons((current) => {
      const nextSeasons = new Set(currentlyOpen);
      if (nextSeasons.has(season)) nextSeasons.delete(season);
      else nextSeasons.add(season);
      const next = new Map(current);
      next.set(riderId, nextSeasons);
      return next;
    });
  }

  function toggle(riderId: string) {
    setOpenIds((current) => {
      const next = new Set(current);
      if (next.has(riderId)) next.delete(riderId);
      else next.add(riderId);
      return next;
    });
  }

  return (
    <div className="mt-3 grid min-w-0 gap-2">
      {response.results.map((match) => {
        const isOpen = singleResult || openIds.has(match.riderId);
        const listId = `rider-appearances-${match.riderId.replace(/[^A-Za-z0-9_-]/g, "_")}`;
        const seasonGroups = groupAppearancesBySeason(match.appearances);
        const riderOpenSeasons =
          openSeasons.get(match.riderId) ?? new Set(seasonGroups[0] ? [seasonGroups[0].season] : []);
        const truncatedByServer = match.totalAppearances > match.appearances.length;
        return (
          <article key={match.riderId} className="min-w-0 rounded-lg border border-paper-line">
            <h3 className="min-w-0">
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={listId}
                onClick={() => toggle(match.riderId)}
                disabled={singleResult}
                className="flex min-h-11 w-full min-w-0 items-center gap-2 rounded-lg px-3 py-2 text-left outline-none transition-colors hover:bg-muted active:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default disabled:hover:bg-transparent"
              >
                <span className="min-w-0 flex-1">
                  <span className="block break-words font-medium text-ink">{match.name || "名前未登録"}</span>
                  <span className="block break-all font-mono text-xs text-muted-foreground">{match.riderId}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {match.totalAppearances}回の出場{match.dataQuality === "error" ? "・分析データは利用できない場合があります" : ""}
                  </span>
                </span>
                {singleResult ? null : (
                  <span aria-hidden="true" className="shrink-0 text-muted-foreground">{isOpen ? "▴" : "▾"}</span>
                )}
              </button>
            </h3>
            {isOpen ? (
              <div id={listId} className="grid min-w-0 gap-2 border-t border-paper-line p-3">
                {seasonGroups.map(({ season, appearances }) => {
                  const seasonOpen = riderOpenSeasons.has(season);
                  return (
                    <section key={season} className="grid min-w-0 gap-2">
                      <button
                        type="button"
                        data-season-toggle={season}
                        aria-expanded={seasonOpen}
                        onClick={() => toggleSeason(match.riderId, season, riderOpenSeasons)}
                        className="flex min-h-11 w-full items-center justify-between gap-2 rounded-md bg-muted/60 px-3 text-left text-sm font-medium text-ink outline-none transition-colors hover:bg-muted active:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                      >
                        <span>{season}（{appearances.length}件）</span>
                        <span aria-hidden="true" className="text-muted-foreground">{seasonOpen ? "▴" : "▾"}</span>
                      </button>
                      {seasonOpen
                        ? appearances.map((appearance) => (
                            <Link
                              key={`${appearance.meetId}-${appearance.categoryId}`}
                              href={appearanceHref(match, appearance)}
                              className="flex min-h-11 min-w-0 flex-col justify-center rounded-md border border-paper-line px-3 py-2 text-sm hover:bg-flag-soft focus-visible:bg-flag-soft focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring"
                            >
                              <span className="break-words font-medium text-ink">{appearance.meetName}</span>
                              <span className="break-words text-xs text-muted-foreground">
                                {appearance.meetDate} · {appearance.categoryName}
                                {appearance.series ? ` · ${appearance.series}` : ""}
                              </span>
                            </Link>
                          ))
                        : null}
                    </section>
                  );
                })}
                {truncatedByServer ? (
                  <p className="text-xs text-muted-foreground">新しい順に{match.appearances.length}件まで表示しています。</p>
                ) : null}
              </div>
            ) : null}
          </article>
        );
      })}
    </div>
  );
}
