export const HOME_MEET_PAGE_SIZE = 40;

export function getVisibleMeetCount(
  total: number,
  requested: number,
): { shown: number; remaining: number } {
  const shown = Math.max(0, Math.min(total, requested));
  return { shown, remaining: Math.max(0, total - shown) };
}

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"] as const;

export function formatMeetDateParts(
  meetDate: string,
): { monthDay: string; yearWeekday: string } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(meetDate);
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return {
    monthDay: `${month}/${String(day).padStart(2, "0")}`,
    yearWeekday: `${year} ${WEEKDAYS[date.getUTCDay()]}`,
  };
}

export function formatMeetMonth(meetDate: string): string {
  const match = /^(\d{4})-(\d{2})/.exec(meetDate);
  return match ? `${match[1]}年${Number(match[2])}月` : "日付不明";
}

const NEW_MEET_DAYS = 7;

/** 開催から7日以内（日本時間）の大会か。 */
export function isNewMeet(meetDate: string, now: number): boolean {
  const start = Date.parse(`${meetDate}T00:00:00+09:00`);
  const elapsed = now - start;
  return elapsed >= 0 && elapsed < (NEW_MEET_DAYS + 1) * 24 * 60 * 60 * 1000;
}

export interface HomePaging {
  key: string;
  count: number;
}

export function syncHomePaging(paging: HomePaging, filterKey: string): HomePaging {
  return paging.key === filterKey
    ? paging
    : { key: filterKey, count: HOME_MEET_PAGE_SIZE };
}
