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
import { useRaceData } from "@/hooks/useRaceData";
import { DATA_BASE_URL, describeDataLoadError } from "@/lib/dataSource";
import {
  MAX_ALL_COMPARISON_RIDERS,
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
import {
  classifyResultsPresentation,
  getResultsDisclosureOpen,
} from "@/lib/resultsPresentation";
import {
  getSupportingDisclosureLifecycleDecision,
  isResultsRiderSelectionNavigation,
  shouldRevealAnalysisRegion,
} from "@/lib/resultsInteraction";
import {
  INITIAL_MOBILE_RACE_TAB,
  mobileRaceTabId,
  mobileRaceTabPanelId,
  type MobileRaceTab,
} from "@/lib/mobileRaceTabs";
import { RaceHeader } from "@/components/RaceHeader";
import { MobileRaceTabBar } from "@/components/MobileRaceTabBar";
import { RiderHeadlineCard } from "@/components/RiderHeadlineCard";
import { ShareRaceLink } from "@/components/ShareRaceLink";
import { RaceResultsTable } from "@/components/RaceResultsTable";
import { AnalysisControlDeck } from "@/components/AnalysisControlDeck";
import { RiderSelector } from "@/components/RiderSelector";
import { SummaryCard } from "@/components/SummaryCard";
import { LapSummaryCard } from "@/components/LapSummaryCard";
import { LapDetailDisclosure } from "@/components/LapDetailDisclosure";
import { ChartTabs } from "@/components/ChartTabs";
import { Disclosure } from "@/components/Disclosure";
import {
  getRaceAnalysisAdjustmentMessage,
  getResultsDisclosureLabel,
} from "@/lib/supportingPresentation";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface RaceViewerProps {
  meet: MeetEntry;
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

export function RaceViewer({ meet }: RaceViewerProps) {
  const searchParams = useSearchParams();
  const isDesktop = useIsDesktopPresentation();
  const [requestedState, setRequestedState] = useState<RaceUrlState>(() =>
    initialRaceStateFromQuery(searchParams.toString()),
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
  const resultsSelectionNavigationRef = useRef<string | null>(null);
  const [desktopResultsOpen, setDesktopResultsOpen] = useState(false);
  const desktopResultsRef = useRef<HTMLDetailsElement | null>(null);
  const [mobileTab, setMobileTab] = useState<MobileRaceTab>(
    INITIAL_MOBILE_RACE_TAB,
  );
  const mobileScrollPositionsRef = useRef<
    Partial<Record<MobileRaceTab, number>>
  >({});
  const previousMobileTabRef = useRef<MobileRaceTab>(mobileTab);
  const shouldRevealResultsRef = useRef(false);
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
    setCurrentViewQuery(viewKey);
    return () => setCurrentViewQuery("");
  }, [viewKey]);

  useEffect(() => {
    if (lastActionRef.current === null) return;
    if (!race || isLoading || error || !normalizedUrlState) return;

    const frameId = window.requestAnimationFrame(() => {
      lastActionRef.current = null;
      if (resultsSelectionNavigationRef.current !== null) {
        const analysisRegion = document.getElementById(ANALYSIS_REGION_ID);
        if (analysisRegion instanceof HTMLElement) {
          const rect = analysisRegion.getBoundingClientRect();
          if (shouldRevealAnalysisRegion(rect, window.innerHeight)) {
            analysisRegion.scrollIntoView({ block: "start" });
          }
        }
        focusCurrentAnalysisControl(isDesktop);
        resultsSelectionNavigationRef.current = null;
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

  useLayoutEffect(() => {
    if (previousMobileTabRef.current === mobileTab) return;
    previousMobileTabRef.current = mobileTab;
    window.scrollTo({ top: mobileScrollPositionsRef.current[mobileTab] ?? 0 });
  }, [mobileTab]);

  const selfRiderId = currentViewState.selfRiderId;
  const pinnedRiderIds = currentViewState.pinnedRiderIds;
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
      setDesktopResultsOpen(false);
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
      mobileScrollPositionsRef.current.graph = 0;
      selectPrimaryRider(riderId);
      setMobileTab("graph");
      window.scrollTo({ top: 0 });
      return;
    }
    if (isResultsRiderSelectionNavigation(selfRiderId, riderId)) {
      resultsSelectionNavigationRef.current = riderId;
      setDesktopResultsOpen(false);
    }
    selectPrimaryRider(riderId);
  }

  function changeMobileTab(nextTab: MobileRaceTab) {
    if (nextTab === mobileTab) return;
    mobileScrollPositionsRef.current[mobileTab] = window.scrollY;
    setMobileTab(nextTab);
  }

  function openResultsDisclosure() {
    shouldRevealResultsRef.current = true;
    setDesktopResultsOpen(true);
  }

  useEffect(() => {
    if (!shouldRevealResultsRef.current) return;
    const resultsElement = isDesktop ? desktopResultsRef.current : null;
    if (!resultsElement) return;
    shouldRevealResultsRef.current = false;
    requestAnimationFrame(() => {
      resultsElement.scrollIntoView({ block: "start", behavior: "smooth" });
    });
  }, [desktopResultsOpen, isDesktop]);

  function addPinnedRider(riderId: string) {
    if (
      riderId === selfRiderId ||
      pinnedRiderIds.includes(riderId) ||
      pinnedRiderIds.length >= MAX_PINNED_FIXED_RIDERS
    )
      return;
    const nextPinnedRiderIds = [...pinnedRiderIds, riderId];
    updateRaceState({ fixed: nextPinnedRiderIds }, "comparison");
  }

  function removePinnedRider(riderId: string) {
    const nextPinnedRiderIds = pinnedRiderIds.filter(
      (pinnedId) => pinnedId !== riderId,
    );
    updateRaceState({ fixed: nextPinnedRiderIds }, "comparison");
  }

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

  function changeComparisonMode(mode: ComparisonMode) {
    if (mode === "all" && graphableRiders.length > MAX_ALL_COMPARISON_RIDERS)
      return;
    const nextPinnedRiderIds = mode === "pinned" ? pinnedRiderIds : [];
    updateRaceState({ compare: mode, fixed: nextPinnedRiderIds }, "comparison");
  }

  function changeTab(tab: ChartTab) {
    updateRaceState({ tab, lap: currentViewState.pinnedLapNumber }, "metric");
  }

  function hoverLap(lapNumber: number) {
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

  if (isLoading && !error)
    return (
      <div className="p-4 text-center text-muted-foreground" role="status">
        リザルトを読み込み中…
      </div>
    );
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
  const resultsPresentation = classifyResultsPresentation(
    isDesktop,
    isAnalysisState,
  );

  const resultsTable = (
    <RaceResultsTable
      race={race}
      selectedRiderId={selfRiderId}
      onSelect={selectRiderFromResults}
      embedded={isDesktop && isAnalysisState}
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
        </>
      )}
    </div>
  );

  const analysisControlDeck =
    isAnalysisState && selfRider ? (
      <AnalysisControlDeck
        riders={race.riders}
        graphableRiders={graphableRiders}
        categoryName={race.category}
        selectedRiderId={selfRiderId}
        comparisonRiders={comparisonRiders}
        comparisonMode={comparisonMode}
        displayedCount={comparisonRiders.length}
        pinnedCount={pinnedRiderIds.length}
        pinnedRiderIds={pinnedRiderIds}
        isDesktop={isDesktop}
        onSelectRider={selectPrimaryRider}
        onChangeComparisonMode={changeComparisonMode}
        onAddPinnedRider={addPinnedRider}
        onRemovePinnedRider={removePinnedRider}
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

  const activeDesktopResultsDisclosure = isAnalysisState ? (
    <Disclosure
      ref={desktopResultsRef}
      id="active-results-disclosure-desktop"
      open={getResultsDisclosureOpen(resultsPresentation, desktopResultsOpen)}
      className="min-w-0 scroll-mt-28 sm:scroll-mt-24"
      onOpenChange={setDesktopResultsOpen}
      summary={getResultsDisclosureLabel(race.riders.length)}
      contentClassName="min-w-0 p-3"
    >
      {resultsTable}
    </Disclosure>
  ) : null;

  const mobileGraphContent = (
    <div data-analysis-content className="flex min-w-0 flex-col gap-3">
      {summary && selfRider ? (
        <RiderHeadlineCard rider={selfRider} summary={summary} />
      ) : null}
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
      {analysisAlert ?? (
        <>
          {summaryCards}
          {analysisLapDetail}
        </>
      )}
    </div>
  );

  const mobilePanel = (
    <div
      role="tabpanel"
      id={mobileRaceTabPanelId(mobileTab)}
      aria-labelledby={mobileRaceTabId(mobileTab)}
      className="min-w-0"
    >
      {mobileTab === "results" ? (
        resultsTable
      ) : mobileTab === "graph" ? (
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
      ) : (
        mobileSummaryContent
      )}
    </div>
  );

  return (
    <main
      className={`mx-auto flex w-full max-w-[1920px] flex-col gap-3 px-4 py-2 sm:px-6 sm:py-3 xl:px-8 2xl:px-12${
        isDesktop ? "" : " has-mobile-race-tabbar"
      }`}
    >
      <RaceHeader
        race={race}
        listHref={listHref}
        meetName={meet.meetName}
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
                  aria-describedby="category-select-description"
                  className="min-h-11 min-w-0 flex-1 sm:min-h-8"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {categories.map((category) => (
                      <SelectItem key={category.raceId} value={category.raceId}>
                        {category.name || category.raceId}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <FieldDescription
              id="category-select-description"
              className="sr-only pl-0 text-xs sm:not-sr-only"
            >
              この大会のカテゴリーを選択します。
            </FieldDescription>
          </Field>
        }
        resultsAction={
          isDesktop && isAnalysisState ? (
            <Button
              type="button"
              variant="outline"
              aria-controls="active-results-disclosure-desktop"
              aria-expanded={desktopResultsOpen}
              onClick={openResultsDisclosure}
              className="min-h-11"
            >
              {getResultsDisclosureLabel(race.riders.length)}
            </Button>
          ) : undefined
        }
      />
      {resultsPresentation === "full" ? resultsTable : null}

      {!isDesktop && race.riders.length > 0 ? mobilePanel : null}

      {isDesktop && race.riders.length > 0 ? (
        <div className="flex min-w-0 flex-col gap-4">
          <section
            id={ANALYSIS_REGION_ID}
            data-race-analysis-region
            tabIndex={-1}
            aria-labelledby="race-analysis-heading"
            className="scroll-mt-56 flex flex-col gap-3 rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:scroll-mt-40 lg:scroll-mt-32"
          >
            <h2
              id="race-analysis-heading"
              tabIndex={-1}
              className="sr-only lg:col-span-2"
            >
              周回分析
            </h2>
            {isAnalysisState && selfRider ? (
              <>
                {analysisControlDeck}
                {analysisMain}
              </>
            ) : (
              <>
                {browseRiderSelector}
                {analysisMain}
              </>
            )}
          </section>
          {resultsPresentation === "desktop-disclosure"
            ? activeDesktopResultsDisclosure
            : null}
        </div>
      ) : null}
      {isDesktop ? null : (
        <MobileRaceTabBar activeTab={mobileTab} onChange={changeMobileTab} />
      )}
    </main>
  );
}
