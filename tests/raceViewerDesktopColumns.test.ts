import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { createElement, createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { RaceHeader } from "../components/RaceHeader";

const viewer = readFileSync(
  new URL("../components/RaceViewer.tsx", import.meta.url),
  "utf8",
);
const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");

test("desktop race page puts a sticky results column beside the analysis", () => {
  assert.match(viewer, /race-desktop-results/);
  assert.match(viewer, /comparisonRiderIds=/);
  assert.match(viewer, /<RiderHeadlineCard/);
  assert.doesNotMatch(viewer, /getResultsDisclosureLabel|resultsAction=/);
  const block = css.match(/\.race-desktop-results \{[^}]*\}/)?.[0] ?? "";
  assert.match(block, /position: sticky/);
  assert.match(block, /--race-header-height/);
  assert.match(block, /overflow-y: auto/);
});

test("the sticky header height is measured into a CSS variable", () => {
  assert.match(viewer, /ResizeObserver/);
  assert.match(viewer, /--race-header-height/);
});

test("RaceHeader forwards a ref to its sticky header element", () => {
  const ref = createRef<HTMLElement>();
  const html = renderToStaticMarkup(
    createElement(RaceHeader, {
      race: { raceId: "r", raceName: "R", category: "C1", updatedAt: "2026-11-28", riders: [] },
      listHref: "/",
      meetName: "Meet",
      categorySelector: null,
      headerRef: ref,
    }),
  );
  assert.match(html, /<header/);
  const source = readFileSync(new URL("../components/RaceHeader.tsx", import.meta.url), "utf8");
  assert.match(source, /ref=\{headerRef\}/);
});
