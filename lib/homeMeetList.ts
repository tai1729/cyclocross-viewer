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

export interface HomePaging {
  key: string;
  count: number;
}

export function syncHomePaging(paging: HomePaging, filterKey: string): HomePaging {
  return paging.key === filterKey
    ? paging
    : { key: filterKey, count: HOME_MEET_PAGE_SIZE };
}
