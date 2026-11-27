import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ShareRaceLinkPanel } from "../components/ShareRaceLink";

const noop = () => {};

function renderPanel(
  overrides: Partial<Parameters<typeof ShareRaceLinkPanel>[0]> = {},
): string {
  return renderToStaticMarkup(
    createElement(ShareRaceLinkPanel, {
      url: "https://x.test/race/KNS-267-004",
      includeView: false,
      onIncludeViewChange: noop,
      status: "idle",
      canNativeShare: false,
      onCopy: noop,
      onNativeShare: noop,
      ...overrides,
    }),
  );
}

test("share panel leaves 今の表示を含める unchecked by default", () => {
  const html = renderPanel();
  assert.match(html, /今の表示を含める/);
  assert.doesNotMatch(html, /type="checkbox"[^>]*checked/);
});

test("share panel shows the generated link in a read-only field without autofocus", () => {
  const html = renderPanel();
  assert.match(html, /value="https:\/\/x\.test\/race\/KNS-267-004"/);
  assert.match(html, /readOnly|readonly/);
  assert.doesNotMatch(html, /autofocus/i);
});

test("share panel offers native share only when available", () => {
  assert.doesNotMatch(renderPanel({ canNativeShare: false }), /共有…/);
  assert.match(renderPanel({ canNativeShare: true }), /共有…/);
});

test("share panel announces copy results in text", () => {
  assert.match(renderPanel({ status: "copied" }), /コピーしました/);
  assert.match(
    renderPanel({ status: "failed" }),
    /コピーできませんでした。リンクを選択してコピーしてください/,
  );
  assert.match(renderPanel(), /aria-live="polite"/);
});

test("share panel copy button is touch sized", () => {
  assert.match(renderPanel(), /リンクをコピー/);
  assert.match(renderPanel(), /min-h-11/);
});

test("share sheet has no inner dialog padding that counts as a backdrop tap", () => {
  const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  const block = css.match(/\.share-dialog \{[^}]*\}/)?.[0] ?? "";
  assert.match(block, /padding: 0;/);
});
