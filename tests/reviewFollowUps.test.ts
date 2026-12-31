import assert from "node:assert/strict";
import test from "node:test";
import { getCategoryGroupLabel, groupConsecutiveCategories } from "../lib/categoryGroups";
import { MAX_FAVORITE_RIDERS, parseFavoriteRiders, toggleFavoriteRider } from "../lib/favoriteRiders";
import { buildFeed } from "../lib/feed";
import { isNewMeet } from "../lib/homeMeetList";
import { readHomeView, writeHomeView } from "../lib/homeViewStorage";
import { buildLapTable, buildLapTableCsv } from "../lib/lapTable";
import { formatMeetName } from "../lib/meetName";
import { getMeetNeighbors } from "../lib/meetNeighbors";
import { getCategoryPodium } from "../lib/meetSummary";
import { getPaceStability } from "../lib/paceStability";
import { readRaceView, writeRaceView } from "../lib/raceViewStorage";
import { buildHeadToHead, buildRiderHistory } from "../lib/riderHistory";
import { searchRiderDiscoveryIndexWithTotal, type RiderDiscoveryAppearance } from "../lib/riderDiscovery";
import { getMeetPageMetadata, serializeJsonLd } from "../lib/seoMetadata";
import type { MeetEntry, RaceResult, Rider } from "../lib/types";

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  };
}

function rider(riderId: string, finalPosition: number, times: number[], extra: Partial<Rider> = {}): Rider {
  let cumulativeTimeSec = 0;
  return {
    riderId, name: riderId, finalPosition, status: "finished", dataQuality: "ok",
    laps: times.map((lapTimeSec, index) => {
      cumulativeTimeSec += lapTimeSec;
      return { lapNumber: index + 1, lapTimeSec, cumulativeTimeSec, rankAtLap: finalPosition };
    }),
    ...extra,
  };
}

function race(raceId: string, riders: Rider[]): RaceResult {
  return { raceId, raceName: "Race", category: "C1", updatedAt: "2026-12-27", riders };
}

function meet(meetId: string, meetDate: string, extra: Partial<MeetEntry> = {}): MeetEntry {
  return { meetId, season: "2026-27", meetDate, series: "関西", meetName: meetId, categories: [], ...extra };
}

function appearance(raceId: string, meetDate = "2026-12-27"): RiderDiscoveryAppearance {
  return { meetId: "M", meetName: "大会", meetDate, season: "2026-27", series: "関西", raceId, categoryId: raceId, categoryName: "C1" };
}

test("race view is remembered per meet and broken values are ignored", () => {
  const storage = memoryStorage();
  writeRaceView(storage, "A", { query: "category=1&rider=x", mobileTab: "graph" });
  assert.deepEqual(readRaceView(storage, "A"), { query: "category=1&rider=x", mobileTab: "graph" });
  assert.equal(readRaceView(storage, "B"), null);
  storage.setItem("ajocc:race-view:B", '{"query":"x","mobileTab":"nope"}');
  assert.equal(readRaceView(storage, "B"), null);
  storage.setItem("ajocc:race-view:B", "{");
  assert.equal(readRaceView(storage, "B"), null);
  assert.equal(readRaceView(null, "A"), null);
});

test("home view keeps the name filter, page size and scroll position", () => {
  const storage = memoryStorage();
  const view = { nameQuery: "マキノ", paging: { key: "a", count: 80 }, scrollY: 1200 };
  writeHomeView(storage, view);
  assert.deepEqual(readHomeView(storage), view);
  storage.setItem("ajocc:home-view", '{"nameQuery":1,"paging":{"key":"a","count":-1},"scrollY":"x"}');
  assert.deepEqual(readHomeView(storage), { nameQuery: "", paging: null, scrollY: null });
});

test("categories are labelled by kind without changing their order", () => {
  const expected: Record<string, string> = {
    ME1: "男子", E1: "男子", C4A: "男子", "UCI-Men Elite": "男子",
    WE1: "女子", CL1: "女子", W1: "女子", "UCI-Women Elite": "女子",
    MM35: "マスターズ・年代別", CM1: "マスターズ・年代別", M3A: "マスターズ・年代別", WM: "マスターズ・年代別", "A60-64": "マスターズ・年代別",
    MU17: "ジュニア・U", WU15: "ジュニア・U", U15: "ジュニア・U", MJ: "ジュニア・U", CJ: "ジュニア・U", "UCI-Men Junior": "ジュニア・U",
    CK3: "キッズ", "Category Kids2": "キッズ", CC: "その他",
  };
  for (const [name, label] of Object.entries(expected)) assert.equal(getCategoryGroupLabel(name), label, name);
  const names = ["ME1", "ME2", "CK1", "ME3"];
  const groups = groupConsecutiveCategories(names.map((name, order) => ({ raceId: name, name, order })));
  assert.deepEqual(groups.flatMap(({ categories }) => categories.map(({ name }) => name)), names);
  assert.deepEqual(groups.map(({ label }) => label), ["男子", "キッズ", "男子"]);
});

test("meet neighbours stay inside the same season and series", () => {
  const meets = [
    meet("3", "2026-12-20"), meet("1", "2026-10-01"), meet("2", "2026-11-01"),
    meet("other", "2026-11-05", { series: "東北" }), meet("old", "2025-12-01", { season: "2025-26" }),
  ];
  const links = (id: string) => {
    const { previous, next } = getMeetNeighbors(meets, meets.find(({ meetId }) => meetId === id)!);
    return [previous?.meetId, next?.meetId];
  };
  assert.deepEqual(links("2"), ["1", "3"]);
  assert.deepEqual(links("1"), [undefined, "2"]);
  assert.deepEqual(links("other"), [undefined, undefined]);
});

test("pace stability skips lap 1 and needs three measured laps", () => {
  const steady = rider("steady", 1, [900, 300, 300, 300, 300]);
  const fading = rider("fading", 2, [300, 300, 300, 330, 330]);
  const result = getPaceStability(steady, [steady, fading]);
  assert.equal(result?.variationPercent, 0);
  assert.equal(result?.secondHalfChangeSec, 0);
  assert.equal(result?.rank, null);
  assert.equal(getPaceStability(fading, [])?.secondHalfChangeSec, 30);
  assert.equal(getPaceStability(rider("short", 1, [300, 300, 300]), []), null);
  const field = [steady, fading, ...[3, 4, 5].map((n) => rider(`r${n}`, n, [300, 300, 310, 300 + n * 20]))];
  const ranked = getPaceStability(steady, field);
  assert.deepEqual([ranked?.rank, ranked?.rankedRiders], [1, 5]);
});

test("lap table leaves gaps empty and the CSV cannot start a formula", () => {
  const gap = rider("gap", 2, [300, 310, 320]);
  gap.laps.splice(1, 1);
  const table = buildLapTable(race("R", [gap, rider("=SUM(A1)", 1, [290, 280, 300]), rider("dnf", 3, [350], { status: "dnf" })]));
  assert.deepEqual(table.lapNumbers, [1, 2, 3]);
  assert.deepEqual(table.rows[0].lapTimes, [290, 280, 300]);
  assert.equal(table.rows[0].fastestLapNumber, 2);
  assert.deepEqual(table.rows[1].lapTimes, [300, null, null]);
  const csv = buildLapTableCsv(table);
  assert.ok(csv.startsWith("\ufeff順位,"));
  assert.match(csv, /\r\n1,'=SUM\(A1\),'=SUM\(A1\),4:50,4:40,5:00\r\n/);
  assert.match(csv, /DNF,dnf,dnf,5:50,,/);
});

test("favourites toggle, stop at the limit, and drop malformed values", () => {
  const added = toggleFavoriteRider([], { riderId: "a", name: "A" });
  assert.deepEqual(added, [{ riderId: "a", name: "A" }]);
  assert.deepEqual(toggleFavoriteRider(added!, { riderId: "a", name: "A" }), []);
  const full = Array.from({ length: MAX_FAVORITE_RIDERS }, (_, i) => ({ riderId: `${i}`, name: "x" }));
  assert.equal(toggleFavoriteRider(full, { riderId: "new", name: "N" }), null);
  assert.deepEqual(parseFavoriteRiders('[{"riderId":"a","name":"A","x":1},{"riderId":1},null]'), [{ riderId: "a", name: "A" }]);
  assert.deepEqual(parseFavoriteRiders("{"), []);
});

test("rider history and head-to-head count only officially ranked meetings", () => {
  const races = new Map([
    ["R1", race("R1", [rider("me", 1, [300, 300]), rider("rival", 2, [310, 310])])],
    ["R2", race("R2", [rider("rival", 1, [300]), rider("me", 2, [305], { status: "annotated-rank", officialPositionLabel: "2 (80%Out)" })])],
    ["R3", race("R3", [rider("me", 1, [300]), rider("rival", 2, [310], { status: "dnf" })])],
  ]);
  const appearances = ["R1", "R2", "R3", "missing"].map((id) => appearance(id));
  const history = buildRiderHistory("me", appearances, races);
  assert.deepEqual(history.map(({ positionLabel }) => positionLabel), ["1位", "2 (80%Out)", "1位", null]);
  assert.deepEqual(history.map(({ rankPercent }) => rankPercent), [50, 100, 50, null]);
  const [entry] = buildHeadToHead("me", appearances, races);
  assert.deepEqual([entry.riderId, entry.wins, entry.losses, entry.meetings.length], ["rival", 1, 1, 3]);
  assert.deepEqual(entry.meetings.map(({ gapSec }) => gapSec), [-20, 5, null]);
});

test("meet summary never shows a DNF as a podium place", () => {
  const { podium, starters } = getCategoryPodium(
    { raceId: "R", name: "C1", order: 1 },
    race("R", [rider("b", 2, [310]), rider("a", 1, [300]), rider("d", 3, [], { status: "dnf" })]),
  );
  assert.deepEqual(podium.map(({ riderId }) => riderId), ["a", "b"]);
  assert.equal(starters, 3);
});

test("meet names are tidied for the list only by dropping separators and the season", () => {
  assert.equal(formatMeetName("2026-27シーズン_山口シクロクロス第1戦_リフレッシュパーク豊浦ステージ"), "山口シクロクロス第1戦 リフレッシュパーク豊浦ステージ");
  assert.equal(formatMeetName("シクロクロスミーティングシリーズ　シーズン2026-2027　第8戦南信州"), "シクロクロスミーティングシリーズ 第8戦南信州");
  assert.equal(formatMeetName("関西シクロクロス 第7戦"), "関西シクロクロス 第7戦");
  assert.equal(formatMeetName("2026-27"), "2026-27");
});

test("only meets from the last seven days are new", () => {
  const now = Date.parse("2026-12-31T12:00:00+09:00");
  assert.equal(isNewMeet("2026-12-31", now), true);
  assert.equal(isNewMeet("2026-12-24", now), true);
  assert.equal(isNewMeet("2026-12-23", now), false);
  assert.equal(isNewMeet("2027-01-01", now), false);
  assert.equal(isNewMeet("", now), false);
});

test("rider search lists the most recently active riders first", () => {
  const riders = [["a", "2020-01-01"], ["b", "2026-12-01"], ["c", "2024-01-01"]].map(([riderId, date]) => ({
    riderId, name: "山田 太郎", dataQuality: "ok" as const, totalAppearances: 1, appearances: [appearance(riderId, date)],
  }));
  const { results } = searchRiderDiscoveryIndexWithTotal({ riders }, "山田");
  assert.deepEqual(results.map(({ riderId }) => riderId), ["b", "c", "a"]);
});

test("feed escapes names and JSON-LD cannot close its script", () => {
  const feed = buildFeed([meet("M1", "2026-12-27", { meetName: "A & <B>" }), meet("M2", "bad")]);
  assert.match(feed, /<title>A &amp; &lt;B&gt;<\/title>/);
  assert.match(feed, /<pubDate>Sat, 26 Dec 2026 15:00:00 GMT<\/pubDate>/);
  assert.equal(feed.match(/<item>/g)?.length, 2);
  assert.doesNotMatch(serializeJsonLd({ name: "</script>" }), /</);
});

test("shared rider links name the rider but keep the meet page canonical", () => {
  const metadata = getMeetPageMetadata(
    meet("M1", "2026-12-27", { meetName: "マキノ" }),
    { categoryName: "ME1", rider: { name: "山田", positionLabel: "3位", starters: 40 } },
    { category: "R1", rider: "X-1" },
  );
  assert.equal(metadata.title, "山田（3位）・ME1・マキノ");
  assert.equal(metadata.alternates?.canonical, "/race/M1");
  assert.match(JSON.stringify(metadata.openGraph?.images), /meet=M1&category=R1&rider=X-1/);
});
