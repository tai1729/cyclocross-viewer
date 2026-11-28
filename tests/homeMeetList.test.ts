import assert from "node:assert/strict";
import test from "node:test";
import {
  formatMeetDateParts,
  getVisibleMeetCount,
  HOME_MEET_PAGE_SIZE,
} from "../lib/homeMeetList";

test("home meet list shows 40 at a time and reports the remainder", () => {
  assert.equal(HOME_MEET_PAGE_SIZE, 40);
  assert.deepEqual(getVisibleMeetCount(40, 40), { shown: 40, remaining: 0 });
  assert.deepEqual(getVisibleMeetCount(41, 40), { shown: 40, remaining: 1 });
  assert.deepEqual(getVisibleMeetCount(0, 40), { shown: 0, remaining: 0 });
  assert.deepEqual(getVisibleMeetCount(100, 80), { shown: 80, remaining: 20 });
});

test("meet dates split into month/day and year with a UTC weekday", () => {
  assert.deepEqual(formatMeetDateParts("2026-11-23"), {
    monthDay: "11/23",
    yearWeekday: "2026 月",
  });
  assert.equal(formatMeetDateParts("2026-11-22")?.yearWeekday, "2026 日");
});

test("malformed meet dates are not given a weekday", () => {
  assert.equal(formatMeetDateParts(""), null);
  assert.equal(formatMeetDateParts("2026/11/23"), null);
  assert.equal(formatMeetDateParts("2026-02-30"), null);
});

test("paging resets to 40 whenever the filter differs, including A → B → A", async () => {
  const { syncHomePaging } = await import("../lib/homeMeetList");
  const expanded = { key: "|", count: 80 };
  const onB = syncHomePaging(expanded, "2026-27|");
  assert.deepEqual(onB, { key: "2026-27|", count: 40 });
  const backToA = syncHomePaging(onB, "|");
  assert.deepEqual(backToA, { key: "|", count: 40 });
  assert.equal(syncHomePaging(expanded, "|"), expanded);
});
