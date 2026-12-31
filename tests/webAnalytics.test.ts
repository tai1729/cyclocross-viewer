import assert from "node:assert/strict";
import test from "node:test";
import { getAnalyticsPath, redactAnalyticsUrl } from "../lib/webAnalytics";

const ORIGIN = "https://ajocc-laptime-viewer.vercel.app";

test("analytics keeps the meet but drops the shared rider and view", () => {
  assert.equal(
    redactAnalyticsUrl(`${ORIGIN}/race/KNS-267-007?category=30026&rider=KNS-000-1252#x`),
    `${ORIGIN}/race/KNS-267-007`,
  );
  assert.equal(redactAnalyticsUrl(`${ORIGIN}/?season=2026-27`), `${ORIGIN}/`);
});

test("analytics never records which rider page was opened", () => {
  assert.equal(getAnalyticsPath("/rider/KNS-000-1252"), "/rider/[riderId]");
  assert.equal(getAnalyticsPath("/race/KNS-267-007/summary"), "/race/KNS-267-007/summary");
  assert.equal(redactAnalyticsUrl(`${ORIGIN}/rider/KNS-000-1252?a=b`), `${ORIGIN}/rider/[riderId]`);
  assert.equal(redactAnalyticsUrl(`${ORIGIN}/rider/[riderId]`), `${ORIGIN}/rider/[riderId]`);
  assert.equal(redactAnalyticsUrl("not a url"), null);
});
