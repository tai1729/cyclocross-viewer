import assert from "node:assert/strict";
import test from "node:test";
import {
  classifyTouchMove,
  getAdjacentTab,
  getSwipeScrollTop,
  shouldChangeTab,
  startsAtScreenEdge,
} from "../lib/tabSwipe";

test("左は次のタブ、右は前のタブで、両端では回り込まない", () => {
  assert.equal(getAdjacentTab("results", -10), "summary");
  assert.equal(getAdjacentTab("summary", -10), "graph");
  assert.equal(getAdjacentTab("graph", -10), null);
  assert.equal(getAdjacentTab("graph", 10), "summary");
  assert.equal(getAdjacentTab("results", 10), null);
});

test("横の動きだけを横送りにし、縦の動きはスクロールに任せる", () => {
  const base = { elapsedMs: 50, onChart: false };
  assert.equal(classifyTouchMove({ ...base, deltaX: 3, deltaY: 2 }), "undecided");
  assert.equal(classifyTouchMove({ ...base, deltaX: 12, deltaY: 4 }), "swipe");
  assert.equal(classifyTouchMove({ ...base, deltaX: 4, deltaY: 12 }), "other");
});

test("グラフは押さえてから動かすと、値をなぞる操作になる", () => {
  const base = { deltaX: 12, deltaY: 0 };
  assert.equal(classifyTouchMove({ ...base, elapsedMs: 50, onChart: true }), "swipe");
  assert.equal(classifyTouchMove({ ...base, elapsedMs: 300, onChart: true }), "other");
  assert.equal(classifyTouchMove({ ...base, elapsedMs: 300, onChart: false }), "swipe");
});

test("大きく動かすか素早く払うと移り、戻す動きなら取り消す", () => {
  assert.equal(shouldChangeTab(-150, 0, 358), true);
  assert.equal(shouldChangeTab(-60, 0, 358), false);
  assert.equal(shouldChangeTab(-60, -0.8, 358), true);
  assert.equal(shouldChangeTab(-70, -0.25, 358), true);
  assert.equal(shouldChangeTab(-95, 0, 358), true);
  assert.equal(shouldChangeTab(-10, -0.8, 358), false);
  assert.equal(shouldChangeTab(-150, 0.8, 358), false);
});

test("画面の端から始めた動きはブラウザに譲る", () => {
  assert.equal(startsAtScreenEdge(10, 390), true);
  assert.equal(startsAtScreenEdge(380, 390), true);
  assert.equal(startsAtScreenEdge(200, 390), false);
});

test("大会名が見えている間は位置を保ち、進んでいれば前の位置へ合わせる", () => {
  assert.equal(getSwipeScrollTop(100, 220, 900), 100);
  assert.equal(getSwipeScrollTop(500, 220, 900), 900);
  assert.equal(getSwipeScrollTop(500, 220, undefined), 220);
  assert.equal(getSwipeScrollTop(500, 220, 50), 220);
});
