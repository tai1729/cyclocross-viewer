// The address bar no longer mirrors the view, so views publish their state here for feedback.
let currentViewQuery = "";

export function setCurrentViewQuery(query: string): void {
  currentViewQuery = query;
}

export function getCurrentViewQuery(): string {
  return currentViewQuery;
}

export function resolveFeedbackLocation(
  location: { pathname: string; search: string },
  viewQuery: string,
): { pathname: string; search: string } {
  if (location.search) {
    return { pathname: location.pathname, search: location.search };
  }
  return {
    pathname: location.pathname,
    search: viewQuery ? `?${viewQuery}` : "",
  };
}
