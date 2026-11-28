import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  serializeHomeUrlState,
  updateUrlQuery,
} from "../lib/urlState";

const root = process.cwd();
const read = (relativePath: string) => fs.readFileSync(path.join(root, relativePath), "utf8");

test("sticky list link returns to the home route; list filters come from session storage", () => {
  assert.equal(serializeHomeUrlState({ season: "", series: "", unknownParams: [] }), "");

  const viewer = read("components/RaceViewer.tsx");
  assert.match(viewer, /const listHref = "\/";/);
  assert.doesNotMatch(viewer, /getRaceListHref/);
});

test("category navigation keeps the existing rider/comparison/tab/lap reset", () => {
  const nextQuery = updateUrlQuery(
    "season=2025&series=A&category=cat-2&rider=r1&compare=pinned&fixed=r2&tab=pace&lap=3",
    {
      category: "cat-1",
      rider: "",
      compare: 2,
      fixed: [],
      tab: "rank",
      lap: null,
    },
  );

  assert.equal(nextQuery, "season=2025&series=A&category=cat-1");
});

test("RaceHeader owns the single sticky context navigation layer", () => {
  const header = read("components/RaceHeader.tsx");
  const viewer = read("components/RaceViewer.tsx");

  assert.match(header, /data-race-header/);
  assert.match(header, /className="sticky top-0/);
  assert.match(header, /<Link[\s\S]*href=\{listHref\}/);
  assert.match(header, /data-race-header-category/);
  assert.match(viewer, /<RaceHeader[\s\S]*listHref=\{listHref\}[\s\S]*categorySelector=/);
  assert.match(viewer, /data-race-category-trigger/);
  assert.doesNotMatch(viewer, /<div className="flex items-start justify-between gap-3 text-sm">/);
  assert.doesNotMatch(viewer, /<Field className="gap-1">[\s\S]*<RaceHeader/);
});

test("Desktop results stay beside the analysis instead of a reveal disclosure", () => {
  const viewer = read("components/RaceViewer.tsx");

  assert.doesNotMatch(viewer, /active-results-disclosure-desktop|openResultsDisclosure/);
  assert.match(viewer, /race-desktop-results/);
});
