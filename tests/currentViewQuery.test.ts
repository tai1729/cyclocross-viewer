import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { buildFeedbackContext, getFeedbackReturnPath } from "../lib/feedback/context";
import {
  getCurrentViewQuery,
  resolveFeedbackLocation,
  setCurrentViewQuery,
} from "../lib/currentViewQuery";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

test("current view query is published and cleared", () => {
  setCurrentViewQuery("category=29158&rider=R1&tab=gap");
  assert.equal(getCurrentViewQuery(), "category=29158&rider=R1&tab=gap");
  setCurrentViewQuery("");
  assert.equal(getCurrentViewQuery(), "");
});

test("feedback keeps race context after the address bar query was cleared", () => {
  const location = resolveFeedbackLocation(
    { pathname: "/race/KNS-267-004", search: "" },
    "category=29158&rider=KNS-000-4597&tab=gap&lap=3",
  );
  const context = buildFeedbackContext({ location });
  assert.equal(context.meetId, "KNS-267-004");
  assert.equal(context.categoryId, "29158");
  assert.equal(context.riderId, "KNS-000-4597");
  assert.equal(context.metric, "gap");
  assert.equal(context.lap, 3);
  assert.equal(
    getFeedbackReturnPath(location),
    "/race/KNS-267-004?category=29158&rider=KNS-000-4597&tab=gap&lap=3",
  );
});

test("feedback keeps home filters after the address bar query was cleared", () => {
  const location = resolveFeedbackLocation(
    { pathname: "/", search: "" },
    "season=2026-27&series=%E9%96%A2%E8%A5%BF",
  );
  const context = buildFeedbackContext({ location });
  assert.equal(context.season, "2026-27");
  assert.equal(context.series, "関西");
});

test("a query still present in the address bar wins over the published view", () => {
  assert.deepEqual(
    resolveFeedbackLocation({ pathname: "/race/X", search: "?rider=A" }, "rider=B"),
    { pathname: "/race/X", search: "?rider=A" },
  );
});

test("views publish their state and feedback entry reads it", () => {
  assert.match(read("../components/RaceViewer.tsx"), /setCurrentViewQuery\(viewKey\)/);
  assert.match(read("../components/MeetSelector.tsx"), /setCurrentViewQuery\(/);
  assert.match(
    read("../components/feedback/FeedbackEntry.tsx"),
    /resolveFeedbackLocation\(window\.location, getCurrentViewQuery\(\)\)/,
  );
});
