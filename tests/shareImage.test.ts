import assert from "node:assert/strict";
import test from "node:test";
import { getMeetPageMetadata } from "../lib/seoMetadata";
import { buildGapLines, getTitleLayout } from "../lib/shareImage";
import type { RaceResult, Rider } from "../lib/types";

function rider(riderId: string, times: readonly (number | null)[], overrides: Partial<Rider> = {}): Rider {
  return {
    riderId,
    name: riderId,
    finalPosition: 1,
    status: "finished",
    dataQuality: "ok",
    laps: times.flatMap((cumulativeTimeSec, index) =>
      cumulativeTimeSec === null
        ? []
        : [{ lapNumber: index + 1, lapTimeSec: 100, cumulativeTimeSec, rankAtLap: 1 }],
    ),
    ...overrides,
  };
}

const race = (riders: Rider[]): RaceResult => ({
  raceId: "1",
  raceName: "race",
  category: "E1",
  updatedAt: "2026-12-27T00:00:00Z",
  riders,
});
const BOX = { width: 200, height: 100 };

test("共有画像の線は、周回ごとの先頭とのタイム差を示す", () => {
  const lines = buildGapLines(
    race([rider("a", [100, 200, 300]), rider("b", [110, 220, 330])]),
    BOX,
  );
  assert.equal(lines.find(({ riderId }) => riderId === "a")?.path, "M0 0L100 0L200 0");
  assert.deepEqual(lines.find(({ riderId }) => riderId === "b")?.end, { x: 200, y: 100 });
});

test("共有画像の線は、欠けた周回をつながない", () => {
  const lines = buildGapLines(
    race([rider("a", [100, 200, 300, 400]), rider("b", [110, null, 330, 440])]),
    BOX,
  );
  assert.equal((lines.find(({ riderId }) => riderId === "b")?.path.match(/M/g) ?? []).length, 2);
});

test("注目選手の線は、離れていても枠の中に収まる", () => {
  const lines = buildGapLines(
    race([
      ...Array.from({ length: 19 }, (_, index) => rider(`r${index}`, [100, 200 + index])),
      rider("late", [160, 320]),
    ]),
    BOX,
    "late",
  );
  const end = lines.find(({ riderId }) => riderId === "late")?.end;
  assert.ok(end && end.y < BOX.height);
});

test("周回が足りないレースや品質エラーの選手は描かない", () => {
  assert.deepEqual(buildGapLines(race([]), BOX), []);
  assert.deepEqual(buildGapLines(race([rider("a", [100]), rider("b", [110])]), BOX), []);
  const lines = buildGapLines(
    race([rider("a", [100, 200]), rider("b", [110, 230]), rider("x", [120, 240], { dataQuality: "error" })]),
    BOX,
  );
  assert.deepEqual(lines.map(({ riderId }) => riderId), ["a", "b"]);
});

test("大会名は、言葉の途中で改行しない大きさにする", () => {
  assert.deepEqual(getTitleLayout("関西シクロクロス 第7戦 御坊", 456), { fontSize: 57, keepWords: true });
  assert.equal(getTitleLayout("とても長くて区切りのない大会の名前がここに入ります", 456).keepWords, false);
});

test("共有画像のURLは絵柄の版を持つ", () => {
  const { openGraph } = getMeetPageMetadata({ meetId: "KNS-267-007", meetName: "御坊", meetDate: "2026-12-27" });
  assert.match(JSON.stringify(openGraph?.images), /\/api\/og\?v=\d+&meet=KNS-267-007/);
});
