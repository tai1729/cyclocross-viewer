import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { RaceHeader } from "../components/RaceHeader";
import type { RaceResult } from "../lib/types";

test("RaceHeader counts only literal dnf rows as DNF", () => {
  const race: RaceResult = {
    raceId: "race-1",
    raceName: "Race",
    category: "Category",
    updatedAt: "2026-09-14",
    riders: [
      {
        riderId: "finished",
        name: "Finished",
        finalPosition: 1,
        status: "finished",
        dataQuality: "ok",
        laps: [],
      },
      {
        riderId: "annotated",
        name: "Annotated",
        finalPosition: 2,
        status: "annotated-rank",
        officialPositionLabel: "2 LapOut",
        dataQuality: "ok",
        laps: [],
      },
      {
        riderId: "dnf",
        name: "DNF",
        finalPosition: 3,
        status: "dnf",
        dataQuality: "ok",
        laps: [],
      },
    ],
  };

  const html = renderToStaticMarkup(
    createElement(RaceHeader, {
      race,
      listHref: "/",
      meetName: "Meet",
      categorySelector: createElement("span", null, "Category selector"),
    }),
  );

  assert.match(html, /3名（完走1 \/ LapOut 1 \/ DNF 1）/);
  assert.doesNotMatch(html, /3名（完走1 \/ DNF 2）/);
});

test("RaceHeader shows a safe, mobile-visible official result link for the active race", () => {
  const race: RaceResult = {
    raceId: "28344",
    raceName: "Meet / ME1",
    category: "ME1",
    updatedAt: "2026-10-04T07:00:00Z",
    riders: [],
  };

  const html = renderToStaticMarkup(
    createElement(RaceHeader, {
      race,
      listHref: "/",
      meetName: "Meet",
      categorySelector: createElement("span", null, "Category selector"),
    }),
  );

  assert.match(html, /href="https:\/\/data\.cyclocross\.jp\/race\/28344"/);
  assert.match(html, /target="_blank"/);
  assert.match(html, /rel="noopener noreferrer"/);
  assert.match(html, /ME1の公式AJOCCリザルトを新しいタブで開く/);
  assert.match(html, /公式リザルト <span aria-hidden="true">↗<\/span>/);
  assert.match(html, /min-h-11/);
  assert.doesNotMatch(html, /公式リザルト[^<]*hidden/);
});

test("RaceHeader omits the official result link when the race ID is not numeric", () => {
  const race: RaceResult = {
    raceId: "race-1",
    raceName: "Race",
    category: "ME1",
    updatedAt: "2026-10-04T07:00:00Z",
    riders: [],
  };

  const html = renderToStaticMarkup(
    createElement(RaceHeader, {
      race,
      listHref: "/",
      meetName: "Meet",
      categorySelector: createElement("span", null, "Category selector"),
    }),
  );

  assert.doesNotMatch(html, /data\.cyclocross\.jp\/race/);
});

test("RaceHeader does not link to the GitHub data source", () => {
  const race: RaceResult = {
    raceId: "29158",
    raceName: "Race",
    category: "C1",
    updatedAt: "2026-11-25",
    riders: [],
  };
  const html = renderToStaticMarkup(
    createElement(RaceHeader, {
      race,
      listHref: "/",
      meetName: "Meet",
      categorySelector: createElement("span", null, "Category selector"),
    }),
  );
  assert.doesNotMatch(html, /GitHub/);
  assert.doesNotMatch(html, /raw\.githubusercontent|github\.com/);
  assert.match(html, /公式リザルト/);
  assert.doesNotMatch(html, /公式リザルトではありません/);
});
