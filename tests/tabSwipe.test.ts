import assert from "node:assert/strict";
import test from "node:test";
import { getSwipedTab, type SwipeGesture } from "../lib/tabSwipe";

const swipe = (overrides: Partial<SwipeGesture> = {}): SwipeGesture => ({
  startX: 200,
  deltaX: -100,
  deltaY: 10,
  durationMs: 200,
  viewportWidth: 390,
  onChart: false,
  ...overrides,
});

test("左へのスワイプは次のタブ、右へのスワイプは前のタブへ移る", () => {
  assert.equal(getSwipedTab("results", swipe()), "summary");
  assert.equal(getSwipedTab("summary", swipe()), "graph");
  assert.equal(getSwipedTab("graph", swipe({ deltaX: 100 })), "summary");
  assert.equal(getSwipedTab("summary", swipe({ deltaX: 100 })), "results");
});

test("両端のタブでは反対側へ回らない", () => {
  assert.equal(getSwipedTab("graph", swipe()), null);
  assert.equal(getSwipedTab("results", swipe({ deltaX: 100 })), null);
});

test("縦や斜めの動き、短い動き、遅い動きでは移らない", () => {
  assert.equal(getSwipedTab("results", swipe({ deltaY: 80 })), null);
  assert.equal(getSwipedTab("results", swipe({ deltaX: -40 })), null);
  assert.equal(getSwipedTab("results", swipe({ durationMs: 900 })), null);
});

test("画面の端から始めた動きはブラウザの操作に譲る", () => {
  assert.equal(getSwipedTab("summary", swipe({ startX: 10, deltaX: 100 })), null);
  assert.equal(getSwipedTab("summary", swipe({ startX: 380 })), null);
});

test("グラフの上では素早いスワイプだけで移り、なぞる操作を残す", () => {
  assert.equal(getSwipedTab("graph", swipe({ deltaX: 100, onChart: true })), "summary");
  assert.equal(
    getSwipedTab("graph", swipe({ deltaX: 100, durationMs: 400, onChart: true })),
    null,
  );
});
