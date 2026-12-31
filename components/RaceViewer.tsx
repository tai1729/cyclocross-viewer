"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { SwipeTabPanels } from "@/components/SwipeTabPanels";
import { getSwipeScrollTop } from "@/lib/tabSwipe";
import { useRaceData } from "@/hooks/useRaceData";
import { DATA_BASE_URL, describeDataLoadError } from "@/lib/dataSource";
import {
  MAX_PINNED_FIXED_RIDERS,
  useComparisonRiders,
} from "@/hooks/useComparisonRiders";
import {
  createRaceAnalysis,
  getRaceLapNumbers,
  getRaceStory,
  getRiderById,
  getRiderSummary,
  getValidCheckpoints,
} from "@/lib/dataTransform";
import { getFirstGraphableRider } from "@/lib/raceDefaultAnalysis";
import type { MeetEntry } from "@/lib/types";
import {
  applyRaceStatePatch,
  normalizeRaceUrlState,
  serializeRaceUrlState,
  type ChartTab,
  type ComparisonMode,
  type RaceUrlState,
  type UrlStatePatch,
} from "@/lib/urlState";
import { initialRaceStateFromQuery } from "@/lib/raceInitialState";
import { setCurrentViewQuery } from "@/lib/currentViewQuery";
import {
  getRaceNavigationOptions,
  type RaceNavigationAction,
} from "@/lib/raceNavigation";
import { classifyResultsPresentation } from "@/lib/resultsPresentation";
import { getSupportingDisclosureLifecycleDecision } from "@/lib/resultsInteraction";
import {
  getInitialMobileRaceTab,
  type MobileRaceTab,
} from "@/lib/mobileRaceTabs";
import { groupConsecutiveCategories } from "@/lib/categoryGroups";
import type { MeetNeighbors } from "@/lib/meetNeighbors";
import { browserStorage, readRaceView, writeRaceView } from "@/lib/raceViewStorage";
import { AllLapsTable } from "@/components/AllLapsTable";
import { FavoritesInMeet } from "@/components/FavoritesInMeet";
import { MeetNeighborNav } from "@/components/MeetNeighborNav";
import { RaceHeader } from "@/components/RaceHeader";
import { MobileRaceTabBar } from "@/components/MobileRaceTabBar";
import { RiderHeadlineCard } from "@/components/RiderHeadlineCard";
import { RaceSkeleton } from "@/components/RaceSkeleton";
import { ComparisonRangeBar } from "@/components/ComparisonRangeBar";
import { togglePinned } from "@/lib/comparisonRange";
import { ShareRaceLink } from "@/components/ShareRaceLink";
import { RaceResultsTable } from "@/components/RaceResultsTable";
import { AnalysisControlDeck } from "@/components/AnalysisControlDeck";
import { RiderSelector } from "@/components/RiderSelector";
import { SummaryCard } from "@/components/SummaryCard";
import { LapSummaryCard } from "@/components/LapSummaryCard";
import { LapDetailDisclosure } from "@/components/LapDetailDisclosure";
import { ChartTabs } from "@/components/ChartTabs";
import { getRaceAnalysisAdjustmentMessage } from "@/lib/supportingPresentation";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface RaceViewerProps {
  meet: MeetEntry;
  neighbors?: MeetNeighbors;
}

const ANALYSIS_REGION_ID = "race-analysis";

function isCurrentVisibleFocusTarget(
  element: Element | null,
): element is HTMLElement {
  if (!(element instanceof HTMLElement) || !element.isConnected) return false;
  if (
    element.matches(':disabled, [aria-disabled="true"]') ||
    element.closest("fieldset:disabled") ||
    element.closest('[hidden], [aria-hidden="true"]')
  )
    return false;
  const style = window.getComputedStyle(element);
  if (
    style.display === "none" ||
    style.visibility === "hidden" ||
    element.getClientRects().length === 0
  ) {
    return false;
  }

  if (element.getAttribute("role") === "tab") {
    return element.getAttribute("aria-selected") === "true";
  }
  if (element.hasAttribute("aria-pressed")) {
    return element.getAttribute("aria-pressed") === "true";
  }

  if (element.matches("[data-race-category-trigger], #category-select"))
    return true;

  return Boolean(
    element.closest(`#${ANALYSIS_REGION_ID}`) &&
    element.matches(
      [
        "button",
        "input",
        "select",
        "textarea",
        "a[href]",
        '[role="button"]',
        '[role="checkbox"]',
        '[role="combobox"]',
        '[role="listbox"]',
        '[role="menuitem"]',
        '[role="menuitemcheckbox"]',
        '[role="menuitemradio"]',
        '[role="option"]',
        '[role="radio"]',
        '[role="searchbox"]',
        '[role="slider"]',
        '[role="spinbutton"]',
        '[role="switch"]',
        '[role="textbox"]',
      ].join(", "),
    ),
  );
}

function focusCurrentAnalysisControl(includeInputs: boolean): void {
  const analysisRegion = document.getElementById(ANALYSIS_REGION_ID);
  const target = analysisRegion?.querySelector<HTMLElement>(
    includeInputs
      ? '[role="tab"][aria-selected="true"], [data-race-rider-trigger], input'
      : '[role="tab"][aria-selected="true"], [data-race-rider-trigger]',
  );
  if (target && !target.hasAttribute("disabled")) {
    target.focus({ preventScroll: true });
  } else if (analysisRegion instanceof HTMLElement) {
    analysisRegion.focus({ preventScroll: true });
  }
}

function useIsDesktopPresentation(): boolean {
  return useSyncExternalStore(
    (onStoreChange) => {
      const mediaQuery = window.matchMedia("(min-width: 1024px)");
      mediaQuery.addEventListener("change", onStoreChange);
      return () => mediaQuery.removeEventListener("change", onStoreChange);
    },
    () => window.matchMedia("(min-width: 1024px)").matches,
    () => false,
  );
}

interface RaceViewState {
  categoryId: string;
  selfRiderId: string | null;
  pinnedRiderIds: string[];
  comparisonMode: ComparisonMode;
  activeTab: ChartTab;
  activeLapNumber: number | null;
  pinnedLapNumber: number | null;
}

function resolveCategoryId(
  categories: MeetEntry["categories"],
  requestedId: string,
): string {
  return (
    categories.find((category) => category.raceId === requestedId)?.raceId ??
    categories[0]?.raceId ??
    ""
  );
}

function viewStateFromUrl(
  urlState: RaceUrlState,
  categoryId: string,
): RaceViewState {
  return {
    categoryId,
    selfRiderId: urlState.rider || null,
    pinnedRiderIds: [...urlState.fixed],
    comparisonMode: urlState.compare,
    activeTab: urlState.tab,
    activeLapNumber: urlState.lap,
    pinnedLapNumber: urlState.lap,
  };
}

function toRequestedState(state: RaceUrlState): RaceUrlState {
  return {
    season: "",
    series: "",
    category: state.category,
    rider: state.rider,
    compare: state.compare,
    fixed: [...state.fixed],
    tab: state.tab,
    lap: state.lap,
    unknownParams: [],
  };
}

/** タブの中身の先頭が、固定ヘッダーのすぐ下に来る位置。 */
function getMobilePanelTop(): number {
  const start = document.querySelector("[data-mobile-panels]");
  if (!start) return 0;
  const headerHeight = Number.parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue("--race-header-height"),
  );
  return Math.max(0, start.getBoundingClientRect().top + window.scrollY - (headerHeight || 0) - 8);
}

const NO_NEIGHBORS: MeetNeighbors = { previous: null, next: null };

export function RaceViewer({ meet, neighbors = NO_NEIGHBORS }: RaceViewerProps) {
  const searchParams = useSearchParams();
  const isDesktop = useIsDesktopPresentation();
  // 共有リンクの条件を優先し、なければ同じタブで見ていた状態に戻す。
  // 最初の描画は骨組み表示なので、サーバーの表示とは食い違わない。
  const [storedView] = useState(() =>
    searchParams.size > 0
      ? null
      : readRaceView(browserStorage("sessionStorage"), meet.meetId),
  );
  const [requestedState, setRequestedState] = useState<RaceUrlState>(() =>
    initialRaceStateFromQuery(storedView?.query ?? searchParams.toString()),
  );
  const categories = useMemo(
    () => [...meet.categories].sort((a, b) => a.order - b.order),
    [meet.categories],
  );
  const resolvedCategoryId = resolveCategoryId(
    categories,
    requestedState.category,
  );
  const selectedCategory =
    categories.find((category) => category.raceId === resolvedCategoryId) ??
    categories[0];
  const urlViewState = useMemo(
    () => viewStateFromUrl(requestedState, resolvedCategoryId),
    [resolvedCategoryId, requestedState],
  );
  const [hoverState, setHoverState] = useState<{
    viewKey: string;
    raceId: string;
    lapNumber: number;
  } | null>(null);
  const lastActionRef = useRef<RaceNavigationAction | null>(null);
  const previousCategoryIdRef = useRef(resolvedCategoryId);
  const [headerElement, setHeaderElement] = useState<HTMLElement | null>(
    null,
  );
  const desktopResultsRef = useRef<HTMLElement | null>(null);
  const [mobileTab, setMobileTab] = useState<MobileRaceTab>(() =>
    storedView?.mobileTab ??
    getInitialMobileRaceTab(urlViewState.selfRiderId !== null),
  );
  const mobileScrollPositionsRef = useRef<
    Partial<Record<MobileRaceTab, number>>
  >({});
  const previousMobileTabRef = useRef<MobileRaceTab>(mobileTab);
  const [lapDetailOpen, setLapDetailOpen] = useState(false);
  const wasAnalyzingRef = useRef(urlViewState.selfRiderId !== null);

  const { race, isLoading, error, retry } = useRaceData(
    selectedCategory
      ? `${DATA_BASE_URL}/data/race-${selectedCategory.raceId}.json`
      : undefined,
  );
  const raceAnalysis = useMemo(
    () => (race ? createRaceAnalysis(race) : null),
    [race],
  );
  const analysisRace = raceAnalysis?.race ?? race;

  const validRiders = useMemo(
    () =>
      analysisRace?.riders.filter((rider) => rider.dataQuality === "ok") ?? [],
    [analysisRace],
  );
  const graphableRiders = useMemo(
    () => validRiders.filter((rider) => getValidCheckpoints(rider).length > 0),
    [validRiders],
  );
  const defaultRiderId = useMemo(() => {
    if (!race || isLoading || error) return "";
    return (
      getFirstGraphableRider(analysisRace?.riders ?? race.riders)?.riderId ?? ""
    );
  }, [analysisRace, error, isLoading, race]);
  const normalizedUrlState = useMemo(() => {
    if (!race || !analysisRace || isLoading || error) return null;
    const effectiveRequest =
      requestedState.rider || !defaultRiderId
        ? requestedState
        : { ...requestedState, rider: defaultRiderId };
    return normalizeRaceUrlState(effectiveRequest, {
      categories,
      riders: race.riders,
      graphableRiderIds: graphableRiders.map((rider) => rider.riderId),
      lapNumbers: getRaceLapNumbers(analysisRace),
    });
  }, [
    analysisRace,
    categories,
    defaultRiderId,
    error,
    graphableRiders,
    isLoading,
    race,
    requestedState,
  ]);
  const canonicalState = useMemo(
    () =>
      normalizedUrlState
        ? toRequestedState(normalizedUrlState)
        : requestedState,
    [normalizedUrlState, requestedState],
  );
  const viewKey = useMemo(
    () => serializeRaceUrlState(canonicalState),
    [canonicalState],
  );
  const loadedViewState =
    normalizedUrlState && race && analysisRace
      ? {
          ...viewStateFromUrl(
            normalizedUrlState,
            normalizedUrlState.selectedCategoryId ?? resolvedCategoryId,
          ),
          activeLapNumber:
            normalizedUrlState.lap ??
            getRaceLapNumbers(analysisRace)[0] ??
            null,
          pinnedLapNumber: normalizedUrlState.lap,
        }
      : null;
  const durableViewState = loadedViewState ?? urlViewState;
  const hoveredLapNumber =
    hoverState?.viewKey === viewKey && hoverState.raceId === race?.raceId
      ? hoverState.lapNumber
      : null;
  const currentViewState = {
    ...durableViewState,
    activeLapNumber:
      durableViewState.pinnedLapNumber ??
      (analysisRace &&
      hoveredLapNumber !== null &&
      getRaceLapNumbers(analysisRace).includes(hoveredLapNumber)
        ? hoveredLapNumber
        : durableViewState.activeLapNumber),
  };

  useEffect(() => {
    if (window.location.search) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  useEffect(() => {
    writeRaceView(browserStorage("sessionStorage"), meet.meetId, {
      query: serializeRaceUrlState(requestedState),
      mobileTab,
    });
  }, [meet.meetId, mobileTab, requestedState]);

  useEffect(() => {
    setCurrentViewQuery(viewKey);
    return () => setCurrentViewQuery("");
  }, [viewKey]);

  useEffect(() => {
    if (lastActionRef.current === null) return;
    if (!race || isLoading || error || !normalizedUrlState) return;

    const frameId = window.requestAnimationFrame(() => {
      const action = lastActionRef.current;
      lastActionRef.current = null;
      const active = document.activeElement;
      const focusInDesktopResults =
        isDesktop &&
        (action === "rider" || action === "comparison") &&
        // Safari はクリックでボタンにフォーカスを移さないため body のままになる
        (active === document.body ||
          (active instanceof HTMLElement &&
            active.closest(".race-desktop-results") !== null));
      if (focusInDesktopResults) {
        // 結果表で選んだときは、フォーカスもスクロール位置も結果表に残す
      } else if (previousCategoryIdRef.current !== resolvedCategoryId) {
        document
          .querySelector<HTMLElement>("[data-race-category-trigger]")
          ?.focus({ preventScroll: true });
      } else if (!isCurrentVisibleFocusTarget(document.activeElement)) {
        focusCurrentAnalysisControl(isDesktop);
      }
      previousCategoryIdRef.current = resolvedCategoryId;
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [
    error,
    isDesktop,
    isLoading,
    normalizedUrlState,
    race,
    resolvedCategoryId,
    viewKey,
  ]);

  useEffect(() => {
    if (!headerElement) return;
    const root = document.documentElement;
    const update = () =>
      root.style.setProperty(
        "--race-header-height",
        `${Math.round(headerElement.getBoundingClientRect().height)}px`,
      );
    update();
    const observer = new ResizeObserver(update);
    observer.observe(headerElement);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--race-header-height");
    };
  }, [headerElement]);

  useLayoutEffect(() => {
    if (previousMobileTabRef.current === mobileTab) return;
    previousMobileTabRef.current = mobileTab;
    window.scrollTo({
      top: mobileScrollPositionsRef.current[mobileTab] ?? (mobileTab === "graph" ? getMobilePanelTop() : 0),
    });
  }, [mobileTab]);

  const selfRiderId = currentViewState.selfRiderId;
  const pinnedRiderIdsKey = currentViewState.pinnedRiderIds.join("\u0000");
  const pinnedRiderIds = useMemo(
    () => (pinnedRiderIdsKey ? pinnedRiderIdsKey.split("\u0000") : []),
    [pinnedRiderIdsKey],
  );
  const comparisonMode = currentViewState.comparisonMode;
  const comparisonRiders = useComparisonRiders(
    graphableRiders,
    selfRiderId,
    comparisonMode,
    pinnedRiderIds,
  );

  useEffect(() => {
    const isAnalyzing = selfRiderId !== null;
    if (
      getSupportingDisclosureLifecycleDecision({
        isLoading,
        hasError: Boolean(error),
        hasRace: race !== null,
        isAnalyzing,
        wasAnalyzing: wasAnalyzingRef.current,
      }) === "reset"
    ) {
      setLapDetailOpen(false);
    }
    wasAnalyzingRef.current = isAnalyzing;
  }, [error, isLoading, race, selfRiderId]);

  function updateRaceState(
    patch: UrlStatePatch,
    action: RaceNavigationAction,
  ): boolean {
    const nextState = applyRaceStatePatch(canonicalState, patch);
    if (serializeRaceUrlState(nextState) === viewKey) return false;
    setHoverState(null);
    lastActionRef.current = action;
    setRequestedState(nextState);
    if (getRaceNavigationOptions(action, selfRiderId !== null).scroll) {
      window.scrollTo({ top: 0 });
    }
    return true;
  }

  function selectPrimaryRider(riderId: string) {
    const nextPinnedRiderIds = pinnedRiderIds.filter(
      (pinnedId) => pinnedId !== riderId,
    );
    updateRaceState({ rider: riderId, fixed: nextPinnedRiderIds }, "rider");
  }

  function selectRiderFromResults(riderId: string) {
    if (!isDesktop) {
      mobileScrollPositionsRef.current.results = window.scrollY;
      mobileScrollPositionsRef.current.summary = 0;
      selectPrimaryRider(riderId);
      setMobileTab("summary");
      window.scrollTo({ top: 0 });
      return;
    }
    selectPrimaryRider(riderId);
  }

  function openFavorite(riderId: string, categoryId: string) {
    const category = resolveCategoryId(categories, categoryId);
    updateRaceState(
      {
        category: category === categories[0]?.raceId ? "" : category,
        rider: riderId,
        compare: 2,
        fixed: [],
        lap: null,
      },
      category === resolvedCategoryId ? "rider" : "category",
    );
    if (!isDesktop) {
      mobileScrollPositionsRef.current.summary = 0;
      setMobileTab("summary");
    }
  }

  function changeMobileTab(nextTab: MobileRaceTab) {
    if (nextTab === mobileTab) return;
    mobileScrollPositionsRef.current[mobileTab] = window.scrollY;
    setMobileTab(nextTab);
  }

  function swipeMobileTab(nextTab: MobileRaceTab, scrollTop: number) {
    const opensGraphFirst =
      nextTab === "graph" && mobileScrollPositionsRef.current.graph === undefined;
    mobileScrollPositionsRef.current[mobileTab] = window.scrollY;
    mobileScrollPositionsRef.current[nextTab] = scrollTop;
    setMobileTab(nextTab);
    if (!opensGraphFirst) return;
    // 横送りが終わってから、グラフが見える位置まで続けて送る
    requestAnimationFrame(() => {
      const top = getMobilePanelTop();
      if (window.scrollY >= top) return;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
    });
  }

  useEffect(() => {
    if (!isDesktop || !race) return;
    const container = desktopResultsRef.current;
    const row = container?.querySelector<HTMLElement>(
      'tbody button[aria-pressed="true"]',
    );
    if (!container || !row) return;
    const containerRect = container.getBoundingClientRect();
    const rowRect = row.getBoundingClientRect();
    if (rowRect.top < containerRect.top || rowRect.bottom > containerRect.bottom) {
      container.scrollTop +=
        rowRect.top - containerRect.top - containerRect.height / 2;
    }
    // 初回表示とカテゴリー変更のときだけ、選択行を結果表の中で見せる
  }, [isDesktop, race]);

  function changeCategory(value: string) {
    const nextCategoryId = resolveCategoryId(categories, value);
    if (!nextCategoryId) return;
    updateRaceState(
      {
        category:
          nextCategoryId === categories[0]?.raceId ? "" : nextCategoryId,
        rider: "",
        compare: 2,
        fixed: [],
        tab: "rank",
        lap: null,
      },
      "category",
    );
  }

  function togglePinnedRider(riderId: string) {
    if (riderId === selfRiderId) return;
    const current = comparisonMode === "pinned" ? pinnedRiderIds : [];
    const next = togglePinned(current, riderId, MAX_PINNED_FIXED_RIDERS);
    if (!next) return;
    updateRaceState({ compare: next.compare, fixed: next.fixed }, "comparison");
  }

  function changeComparisonMode(mode: ComparisonMode) {
    const nextPinnedRiderIds = mode === "pinned" ? pinnedRiderIds : [];
    updateRaceState({ compare: mode, fixed: nextPinnedRiderIds }, "comparison");
  }

  function changeTab(tab: ChartTab) {
    updateRaceState({ tab, lap: currentViewState.pinnedLapNumber }, "metric");
  }

  function hoverLap(lapNumber: number) {
    if (
      hoverState?.lapNumber === lapNumber &&
      hoverState.viewKey === viewKey &&
      hoverState.raceId === analysisRace?.raceId
    )
      return;
    if (
      currentViewState.pinnedLapNumber === null &&
      analysisRace &&
      getRaceLapNumbers(analysisRace).includes(lapNumber)
    ) {
      setHoverState({ viewKey, raceId: analysisRace.raceId, lapNumber });
    }
  }

  function selectLap(lapNumber: number) {
    updateRaceState({ lap: lapNumber }, "lap");
  }

  function clearLap() {
    updateRaceState({ lap: null }, "lap");
  }

  const listHref = "/";

  if (!selectedCategory) {
    return (
      <Alert variant="destructive">
        <AlertTitle>カテゴリーがありません</AlertTitle>
        <AlertDescription>
          この大会にはカテゴリー情報がありません。
        </AlertDescription>
      </Alert>
    );
  }

  if (isLoading && !error) return <RaceSkeleton />;
  if (error || !race) {
    return (
      <main className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6">
        <Alert variant="destructive">
          <AlertTitle>レースデータを取得できませんでした</AlertTitle>
          <AlertDescription className="flex flex-col items-start gap-3">
            <span>
              {error
                ? describeDataLoadError(
                    error,
                    `${meet.meetName} / ${selectedCategory.name || "選択カテゴリー"}`,
                  )
                : "レースデータを表示できません。"}
            </span>
            <span className="flex w-full flex-col gap-2 sm:flex-row">
              <Button
                type="button"
                onClick={retry}
                disabled={isLoading}
                className="min-h-11"
              >
                {isLoading ? "再試行中…" : "再試行"}
              </Button>
              <Link
                href={listHref}
                className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border bg-background px-3 font-medium text-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                大会一覧へ戻る
              </Link>
            </span>
            <span className="sr-only" aria-live="polite">
              {isLoading ? "レースデータを再取得しています" : ""}
            </span>
          </AlertDescription>
        </Alert>
      </main>
    );
  }

  const normalizedRace = analysisRace ?? race;
  const selfRider = selfRiderId
    ? getRiderById(normalizedRace, selfRiderId)
    : undefined;
  const hasValidData = selfRider?.dataQuality === "ok";
  const hasLapData = selfRider
    ? getValidCheckpoints(selfRider).length > 0
    : false;
  const summary =
    selfRiderId && hasValidData && hasLapData
      ? getRiderSummary(normalizedRace, selfRiderId)
      : null;
  const lapTimeAdjustmentMessage = selfRider
    ? getRaceAnalysisAdjustmentMessage(raceAnalysis?.correctedRiderIds ?? [], [
        ...normalizedRace.riders,
      ])
    : null;
  const raceStory =
    selfRiderId && hasValidData && hasLapData
      ? getRaceStory(normalizedRace, selfRiderId)
      : null;
  const fixedRiders =
    comparisonMode === "pinned"
      ? comparisonRiders.filter((rider) => rider.riderId !== selfRider?.riderId)
      : [];
  const isAnalysisState = selfRiderId !== null;
  const resultsPresentation = classifyResultsPresentation(isDesktop);

  const resultsTable = (
    <RaceResultsTable
      race={race}
      selectedRiderId={selfRiderId}
      onSelect={selectRiderFromResults}
      comparisonRiderIds={comparisonRiders.map((rider) => rider.riderId)}
      density={isDesktop ? "compact" : "default"}
      pinnedRiderIds={comparisonMode === "pinned" ? pinnedRiderIds : []}
      onTogglePinned={togglePinnedRider}
      maxPinned={MAX_PINNED_FIXED_RIDERS}
      showComparedTag={comparisonMode !== "all"}
      pinnableRiderIds={graphableRiders.map((rider) => rider.riderId)}
    />
  );

  const analysisChart =
    summary && selfRider ? (
      <div>
        <ChartTabs
          race={normalizedRace}
          sourceRace={race}
          selfRider={selfRider}
          comparisonRiders={comparisonRiders}
          fixedRiderIds={comparisonMode === "pinned" ? pinnedRiderIds : []}
          isAllMode={comparisonMode === "all"}
          activeTab={currentViewState.activeTab}
          activeLapNumber={currentViewState.activeLapNumber}
          pinnedLapNumber={currentViewState.pinnedLapNumber}
          onTabChange={changeTab}
          onLapHover={hoverLap}
          onLapSelect={selectLap}
          onLapChange={selectLap}
          onClearPin={clearLap}
          comparisonControl={
            <ComparisonRangeBar
              mode={comparisonMode}
              displayedCount={comparisonRiders.length}
              pinnedCount={pinnedRiderIds.length}
              totalCount={normalizedRace.riders.length}
              onChange={changeComparisonMode}
            />
          }
        />
      </div>
    ) : null;

  const analysisLapDetail =
    summary && selfRider ? (
      <LapDetailDisclosure
        primaryRider={selfRider}
        fixedRiders={fixedRiders}
        correctedRiderIds={raceAnalysis?.correctedRiderIds ?? []}
        open={lapDetailOpen}
        onOpenChange={setLapDetailOpen}
      />
    ) : null;

  const allLaps = (
    <AllLapsTable race={normalizedRace} selectedRiderId={selfRiderId} />
  );

  const pickFromResultsButton = isDesktop ? null : (
    <Button
      type="button"
      variant="outline"
      className="mt-2 min-h-11"
      onClick={() => changeMobileTab("results")}
    >
      結果から選手を選ぶ
    </Button>
  );

  const analysisAlert =
    selfRider && !hasValidData ? (
      <Alert>
        <AlertTitle>グラフを表示できません</AlertTitle>
        <AlertDescription>
          この選手の周回データには異常があります。
          {pickFromResultsButton}
        </AlertDescription>
      </Alert>
    ) : selfRider && !hasLapData ? (
      <Alert>
        <AlertTitle>周回データがありません</AlertTitle>
        <AlertDescription>
          この選手にはグラフ表示に必要な周回データがありません。
          {pickFromResultsButton}
        </AlertDescription>
      </Alert>
    ) : summary && selfRider ? null : (
      <Alert>
        <AlertTitle>注目選手を選択してください</AlertTitle>
        <AlertDescription>
          注目選手を選ぶと周回データを比較できます。
          {pickFromResultsButton}
        </AlertDescription>
      </Alert>
    );

  const adjustmentNote = lapTimeAdjustmentMessage ? (
    <p
      role="note"
      data-irregular-lap-time-adjustment
      className="min-w-0 break-words rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-foreground"
    >
      {lapTimeAdjustmentMessage}
    </p>
  ) : null;

  const summaryCards =
    summary && selfRider ? (
      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <SummaryCard summary={summary} raceStory={raceStory} />
        <LapSummaryCard
          primaryRider={selfRider}
          fixedRiders={fixedRiders}
          raceRiders={normalizedRace.riders}
          correctedRiderIds={raceAnalysis?.correctedRiderIds ?? []}
        />
      </div>
    ) : null;

  const analysisMain = (
    <div data-analysis-content className="flex min-w-0 flex-col gap-4">
      {analysisAlert ?? (
        <>
          {adjustmentNote}
          <div data-analysis-chart-stage className="min-w-0">
            {analysisChart}
          </div>
          {summaryCards}
          {analysisLapDetail}
          {allLaps}
        </>
      )}
    </div>
  );

  const analysisControlDeck =
    isAnalysisState && selfRider ? (
      <AnalysisControlDeck
        riders={race.riders}
        categoryName={race.category}
        selectedRiderId={selfRiderId}
        comparisonRiders={comparisonRiders}
        comparisonMode={comparisonMode}
        isDesktop={isDesktop}
        onSelectRider={selectPrimaryRider}
        onRequestRiderChange={() => changeMobileTab("results")}
      />
    ) : null;

  const browseRiderSelector =
    !isAnalysisState || !selfRider ? (
      <RiderSelector
        riders={race.riders}
        categoryName={race.category}
        selectedRiderId={selfRiderId}
        onSelect={selectPrimaryRider}
      />
    ) : null;

  const meetLinks = (
    <>
      <Link
        href={`/race/${encodeURIComponent(meet.meetId)}/summary`}
        className="inline-flex min-h-11 items-center rounded-sm text-xs text-flag underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 lg:text-sm"
      >
        全カテゴリーの上位3名
      </Link>
      <Link
        href="/help#glossary"
        aria-label="用語の説明"
        className="inline-flex min-h-11 items-center rounded-sm text-xs text-flag underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 lg:text-sm"
      >
        用語<span className="max-[374px]:sr-only">の説明</span>
      </Link>
    </>
  );

  const mobileGraphContent = (
    <div data-analysis-content className="flex min-w-0 flex-col gap-3">
      {/* 選手名と順位は選手の選択欄にあるため、カードを省いてグラフを上げる */}
      {analysisControlDeck}
      {analysisAlert ?? (
        <>
          {adjustmentNote}
          <div data-analysis-chart-stage className="min-w-0">
            {analysisChart}
          </div>
        </>
      )}
    </div>
  );

  const mobileSummaryContent = (
    <div className="flex min-w-0 flex-col gap-4">
      {summary && selfRider ? (
        <RiderHeadlineCard rider={selfRider} summary={summary} />
      ) : null}
      {analysisAlert ?? (
        <>
          {summaryCards}
          {analysisLapDetail}
          {allLaps}
        </>
      )}
    </div>
  );

  function renderMobilePanel(tab: MobileRaceTab) {
    if (tab === "graph") {
      return (
        <section
          id={ANALYSIS_REGION_ID}
          data-race-analysis-region
          tabIndex={-1}
          aria-labelledby="race-analysis-heading"
          className="flex flex-col gap-3 rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <h2 id="race-analysis-heading" tabIndex={-1} className="sr-only">
            周回分析
          </h2>
          {mobileGraphContent}
        </section>
      );
    }
    return (
      <div className="flex min-w-0 flex-col gap-3">
        {tab === "results" ? resultsTable : mobileSummaryContent}
      </div>
    );
  }

  const mobilePanel = (
    <SwipeTabPanels
      activeTab={mobileTab}
      getScrollTop={(tab) =>
        getSwipeScrollTop(
          window.scrollY,
          getMobilePanelTop(),
          mobileScrollPositionsRef.current[tab],
        )
      }
      onSwipe={swipeMobileTab}
      renderPanel={renderMobilePanel}
    />
  );

  return (
    <main
      className={`mx-auto flex w-full max-w-[1920px] flex-col gap-3 px-4 py-2 sm:px-6 sm:py-3 xl:px-8 2xl:px-12${
        isDesktop ? "" : " has-mobile-race-tabbar"
      }`}
    >
      <RaceHeader
        headerRef={setHeaderElement}
        race={race}
        listHref={listHref}
        meetName={meet.meetName}
        links={isDesktop ? null : meetLinks}
        shareAction={
          <ShareRaceLink meetId={meet.meetId} state={normalizedUrlState} />
        }
        categorySelector={
          <Field className="gap-1">
            <div className="flex min-w-0 items-center gap-3">
              <FieldLabel htmlFor="category-select" className="shrink-0">
                カテゴリー
              </FieldLabel>
              <Select
                items={categories.map((category) => ({
                  label: category.name || category.raceId,
                  value: category.raceId,
                }))}
                value={selectedCategory.raceId}
                onValueChange={(value) => changeCategory(String(value))}
              >
                <SelectTrigger
                  id="category-select"
                  data-race-category-trigger
                  className="min-h-11 min-w-0 flex-1 sm:min-h-8 pointer-coarse:min-h-11"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {groupConsecutiveCategories(categories).map((group) => (
                    <SelectGroup key={group.categories[0].raceId}>
                      <SelectLabel>{group.label}</SelectLabel>
                      {group.categories.map((category) => (
                        <SelectItem key={category.raceId} value={category.raceId}>
                          {category.name || category.raceId}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </Field>
        }
      />

      <div className="flex min-w-0 flex-wrap items-center gap-x-4 px-1 empty:hidden">
        {isDesktop ? meetLinks : null}
        <FavoritesInMeet
          meetId={meet.meetId}
          selectedRiderId={selfRiderId}
          onSelect={openFavorite}
        />
      </div>

      {isDesktop ? null : mobilePanel}

      {resultsPresentation === "desktop-columns" ? (
        race.riders.length > 0 ? (
          <div className="grid min-w-0 grid-cols-[340px_minmax(0,1fr)] items-start gap-4 xl:grid-cols-[400px_minmax(0,1fr)] 2xl:grid-cols-[420px_minmax(0,1fr)]">
            <aside
              ref={desktopResultsRef}
              aria-label="レース結果"
              className="race-desktop-results min-w-0"
            >
              {resultsTable}
              <div
                aria-hidden="true"
                className="pointer-events-none sticky bottom-0 h-5 bg-linear-to-t from-foreground/15 to-transparent"
              />
            </aside>
            <section
              id={ANALYSIS_REGION_ID}
              data-race-analysis-region
              tabIndex={-1}
              aria-labelledby="race-analysis-heading"
              className="flex min-w-0 flex-col gap-3 rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <h2 id="race-analysis-heading" tabIndex={-1} className="sr-only">
                周回分析
              </h2>
              {summary && selfRider ? (
                <RiderHeadlineCard rider={selfRider} summary={summary} />
              ) : null}
              {isAnalysisState && selfRider ? analysisControlDeck : browseRiderSelector}
              {analysisMain}
            </section>
          </div>
        ) : (
          resultsTable
        )
      ) : null}
      <MeetNeighborNav neighbors={neighbors} series={meet.series} />
      {isDesktop ? null : (
        <MobileRaceTabBar activeTab={mobileTab} onChange={changeMobileTab} />
      )}
    </main>
  );
}
