export type ResultsPresentation = "desktop-columns" | "mobile-tabs";

export interface AnalysisPresentationOrder {
  mainBeforeRail: boolean;
  chartTabsBeforeLapDetail: boolean;
}

export function classifyResultsPresentation(
  isDesktop: boolean,
): ResultsPresentation {
  return isDesktop ? "desktop-columns" : "mobile-tabs";
}

export function getAnalysisPresentationOrder(isDesktop: boolean): AnalysisPresentationOrder {
  return {
    mainBeforeRail: isDesktop,
    chartTabsBeforeLapDetail: isDesktop,
  };
}
