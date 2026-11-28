import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { getCollapsedDiscoveryStatus } from "../lib/riderDiscoveryStatus";

test("collapsed rider search shows where the search stands", () => {
  assert.equal(getCollapsedDiscoveryStatus("idle", 0), null);
  assert.equal(getCollapsedDiscoveryStatus("loading", 0), "検索中…");
  assert.equal(getCollapsedDiscoveryStatus("complete", 3), "結果 3件");
  assert.equal(getCollapsedDiscoveryStatus("partial", 2), "結果 2件（一部のデータのみ）");
  assert.equal(getCollapsedDiscoveryStatus("empty", 0), "一致なし");
  assert.equal(getCollapsedDiscoveryStatus("retryable", 0), "検索できませんでした");
  assert.equal(getCollapsedDiscoveryStatus("fatal", 0), "検索できませんでした");
});

test("the collapsed toggle shows the status and announces it only on mobile", () => {
  const source = readFileSync(new URL("../components/RiderDiscovery.tsx", import.meta.url), "utf8");
  assert.match(source, /getCollapsedDiscoveryStatus\(state, response\?\.results\.length \?\? 0\)/);
  assert.match(source, /data-rider-discovery-collapsed-status/);
  assert.match(source, /aria-live="polite" className="sr-only lg:hidden"/);
});
