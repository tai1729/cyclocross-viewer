/** 計測に送るページの種類。選手ページはどの選手かを残さない。 */
export function getAnalyticsPath(pathname: string): string {
  return /^\/rider\/[^/]/.test(pathname) ? "/rider/[riderId]" : pathname;
}

/** 検索条件・注目選手などのクエリと、選手ページの AJOCC コードを取り除く。 */
export function redactAnalyticsUrl(value: string): string | null {
  try {
    const url = new URL(value);
    return `${url.origin}${getAnalyticsPath(decodeURIComponent(url.pathname))}`;
  } catch {
    return null;
  }
}
