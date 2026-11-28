import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { RaceSkeleton } from "../components/RaceSkeleton";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("race skeleton mirrors the mobile and desktop layouts and stays announced", () => {
  const html = renderToStaticMarkup(createElement(RaceSkeleton));
  assert.match(html, /role="status"/);
  assert.match(html, /リザルトを読み込み中…/);
  assert.match(html, /grid-cols-3/);
  assert.match(html, /lg:grid/);
  assert.match(html, /motion-reduce:animate-none/);
});

test("race loading states use the skeleton", () => {
  assert.match(read("components/RaceViewer.tsx"), /<RaceSkeleton \/>/);
  assert.match(read("app/race/[meetId]/page.tsx"), /<RaceSkeleton \/>/);
});

test("home loading skeleton follows the new home layout", () => {
  const home = read("components/HomeExperience.tsx");
  assert.match(home, /大会一覧を読み込み中…/);
  assert.match(home, /lg:grid-cols-\[280px_minmax\(0,1fr\)\]/);
});
