"use client";

import Link from "next/link";
import { Search } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import {
  isRiderDiscoveryQueryUsable,
  RIDER_DISCOVERY_MAX_RESULTS,
  RIDER_DISCOVERY_RESULT_LIMIT,
  type RiderDiscoveryAppearance,
  type RiderDiscoveryResponse,
} from "@/lib/riderDiscovery";
import { browserStorage } from "@/lib/raceViewStorage";
import { appearanceHref } from "@/lib/riderLinks";
import {
  getCollapsedDiscoveryStatus,
  getDiscoveryResultSummary,
  type RiderDiscoveryState,
} from "@/lib/riderDiscoveryStatus";

type DiscoveryState = RiderDiscoveryState;

/** 大会を開いて戻ったときに、検索語・結果・開いた選手を元に戻すための控え。 */
interface RememberedSearch {
  query: string;
  state: DiscoveryState;
  response: RiderDiscoveryResponse | null;
  openIds: ReadonlySet<string>;
}
let remembered: RememberedSearch | null = null;
const QUERY_KEY = "ajocc:rider-search";

function readStoredQuery(): string {
  try {
    return browserStorage("sessionStorage")?.getItem(QUERY_KEY) ?? "";
  } catch {
    return "";
  }
}

function storeQuery(query: string): void {
  try {
    browserStorage("sessionStorage")?.setItem(QUERY_KEY, query);
  } catch {
    // 保存できない環境では、再読み込み後に入力し直してもらう。
  }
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

interface RiderDiscoveryProps {
  /** PC で結果を出す広い場所。なければ検索欄の下に出す */
  resultsSlot?: HTMLElement | null;
}

export function RiderDiscovery({ resultsSlot = null }: RiderDiscoveryProps = {}) {
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const [expanded, setExpanded] = useState(remembered !== null);
  const panelId = `rider-discovery-${useId().replaceAll(":", "")}`;
  const [query, setQuery] = useState(() => remembered?.query ?? readStoredQuery());
  const [state, setState] = useState<DiscoveryState>(remembered?.state ?? "idle");
  const [response, setResponse] = useState<RiderDiscoveryResponse | null>(remembered?.response ?? null);
  const [loadingMore, setLoadingMore] = useState(false);
  const usable = isRiderDiscoveryQueryUsable(query);

  function finish(nextState: DiscoveryState, nextResponse: RiderDiscoveryResponse | null, openIds: ReadonlySet<string>) {
    remembered = { query, state: nextState, response: nextResponse, openIds };
    setState(nextState);
    setResponse(nextResponse);
  }

  async function request(searchQuery: string, limit: number): Promise<{ state: DiscoveryState; response: RiderDiscoveryResponse | null }> {
    try {
      const result = await fetch(`/api/riders/search?q=${encodeURIComponent(searchQuery)}&limit=${limit}`);
      const body: unknown = await result.json().catch(() => null);
      if (!result.ok) return { state: result.status === 503 ? "retryable" : "fatal", response: null };
      if (!isResponse(body)) return { state: "fatal", response: null };
      return {
        state: body.status === "partial" ? "partial" : body.results.length ? "complete" : "empty",
        response: body,
      };
    } catch {
      return { state: "retryable", response: null };
    }
  }

  async function search(): Promise<void> {
    if (!usable) return;
    storeQuery(query);
    setState("loading");
    setResponse(null);
    const next = await request(query, RIDER_DISCOVERY_RESULT_LIMIT);
    finish(next.state, next.response, new Set());
  }

  async function showMore(): Promise<void> {
    if (!response) return;
    setLoadingMore(true);
    const next = await request(response.query, response.results.length + RIDER_DISCOVERY_RESULT_LIMIT);
    setLoadingMore(false);
    // 続きを取れなかったときは、表示中の結果を残す。
    if (next.response) finish(next.state, next.response, remembered?.openIds ?? new Set());
  }

  function clear(): void {
    remembered = null;
    storeQuery("");
    setQuery("");
    setState("idle");
    setResponse(null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    void search();
  }

  const totalMatches = response ? (response.totalMatches ?? response.results.length) : 0;
  const collapsedStatus = getCollapsedDiscoveryStatus(state, totalMatches);
  const canShowMore =
    response !== null &&
    totalMatches > response.results.length &&
    response.results.length < RIDER_DISCOVERY_MAX_RESULTS;
  const matches = response?.results.length ? (
    <>
      <DiscoveryResults
        key={response.query}
        response={response}
        initialOpenIds={remembered?.openIds}
        onOpenIdsChange={(openIds) => {
          if (remembered) remembered = { ...remembered, openIds };
        }}
      />
      {canShowMore ? (
        <Button type="button" variant="outline" className="mt-3 min-h-11 w-full" disabled={loadingMore} onClick={() => void showMore()}>
          {loadingMore ? "読み込み中…" : "さらに表示"}
        </Button>
      ) : null}
    </>
  ) : null;
  const useSlot = isDesktop && resultsSlot !== null;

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
        <span className={!expanded && collapsedStatus ? "hidden" : "max-[374px]:hidden"}>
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
      <CardContent className="min-w-0 lg:pt-3">
        <form onSubmit={handleSubmit} className="flex min-w-0 flex-col gap-3 sm:items-start">
          <Field className="min-w-0 flex-1">
            <FieldLabel htmlFor="rider-discovery-query">選手名またはAJOCCコード</FieldLabel>
            <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
              <input id="rider-discovery-query" name="q" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="2文字以上" className="min-h-11 w-full min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" disabled={state === "loading"} />
              <Button type="submit" className="min-h-11 w-full sm:w-auto" aria-describedby="rider-discovery-hint" disabled={state === "loading" || !usable}>{state === "loading" ? "検索中…" : "検索"}</Button>
            </div>
            <FieldDescription id="rider-discovery-hint">2文字以上で検索できます。氏名は漢字など公式リザルトの表記で入力してください（読み仮名では探せません）。</FieldDescription>
          </Field>
        </form>
        <div aria-live="polite" className="mt-4 min-w-0">
          {state === "idle" && <p data-discovery-status="idle" className="sr-only">検索語を入力して検索してください。</p>}
          {state === "loading" && <p data-discovery-status="loading" className="text-sm text-muted-foreground">選手データを確認しています…</p>}
          {state === "fatal" && <Alert variant="destructive" data-discovery-status="fatal"><AlertTitle>検索できません</AlertTitle><AlertDescription>検索語は2文字以上で入力するか、検索条件を確認してください。</AlertDescription></Alert>}
          {state === "retryable" && <Alert variant="destructive" data-discovery-status="retryable"><AlertTitle>検索を完了できません</AlertTitle><AlertDescription className="flex flex-col items-start gap-3"><span>選手データを取得できませんでした。再試行してください。</span><Button type="button" variant="outline" className="min-h-11" onClick={() => void search()}>再試行</Button></AlertDescription></Alert>}
          {state === "partial" && response && <div data-discovery-status="partial" className="flex min-w-0 flex-col gap-3"><Alert><AlertTitle>一部のデータで検索しました</AlertTitle><AlertDescription className="flex flex-col items-start gap-3"><span>確認できないデータがあるため、結果は不完全です。選手が存在しないとは限りません。</span><Button type="button" variant="outline" className="min-h-11" onClick={() => void search()}>再試行</Button></AlertDescription></Alert>{matches ? (useSlot ? null : matches) : <p className="text-sm text-muted-foreground">一致する選手は確認できたデータにはありませんでした。</p>}</div>}
          {state === "complete" && response && <div data-discovery-status="complete"><p className="text-sm text-muted-foreground">{getDiscoveryResultSummary(response.results.length, totalMatches)}</p>{useSlot ? null : matches}</div>}
          {state === "empty" && <p data-discovery-status="empty" className="text-sm text-muted-foreground">一致する選手が見つかりませんでした。検索条件を変えてお試しください。</p>}
        </div>
        {state !== "idle" && state !== "loading" ? (
          <button type="button" onClick={clear} className="mt-1 min-h-11 rounded-sm text-sm underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            検索を消す
          </button>
        ) : null}
      </CardContent>
    </Card>
    {useSlot && matches
      ? createPortal(
          <section aria-label="選手検索の結果" className="mb-3 min-w-0 rounded-xl border border-paper-line bg-card p-4">
            <h2 className="font-bold text-ink">「{response?.query}」の選手</h2>
            {matches}
          </section>,
          resultsSlot,
        )
      : null}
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

interface DiscoveryResultsProps {
  response: RiderDiscoveryResponse;
  initialOpenIds?: ReadonlySet<string>;
  onOpenIdsChange?: (openIds: ReadonlySet<string>) => void;
}

export function DiscoveryResults({ response, initialOpenIds, onOpenIdsChange }: DiscoveryResultsProps) {
  const singleResult = response.results.length === 1;
  const [openIds, setOpenIds] = useState<ReadonlySet<string>>(() => initialOpenIds ?? new Set());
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
    const next = new Set(openIds);
    if (next.has(riderId)) next.delete(riderId);
    else next.add(riderId);
    setOpenIds(next);
    onOpenIdsChange?.(next);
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
                <Link
                  href={`/rider/${encodeURIComponent(match.riderId)}`}
                  className="inline-flex min-h-11 items-center self-start rounded-sm text-sm font-semibold text-flag underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  全成績と順位%の推移を見る
                </Link>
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
                              href={appearanceHref(match.riderId, appearance)}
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
