import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ShareRaceLink, ShareRaceLinkPanel } from "../components/ShareRaceLink";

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
  assert.doesNotMatch(renderPanel({ canNativeShare: false }), /ほかのアプリで共有…/);
  assert.match(renderPanel({ canNativeShare: true }), /ほかのアプリで共有…/);
});

test("share panel announces copy results in text", () => {
  assert.match(renderPanel({ status: "copied" }), /コピーしました/);
  assert.match(
    renderPanel({ status: "failed" }),
    /コピーできませんでした。リンクを選択してコピーしてください/,
  );
  assert.match(renderPanel(), /aria-live="polite"/);
});

test("share panel copy button sits beside the visible link and is touch sized", () => {
  const html = renderPanel();
  const field = html.indexOf('value="https://x.test/race/KNS-267-004"');
  const copy = html.indexOf(">コピー<");
  const checkbox = html.indexOf('type="checkbox"');
  assert.ok(field >= 0 && copy > field, "copy button follows the link field");
  assert.ok(checkbox > copy, "the include-view option comes after the link row");
  assert.match(html, /min-h-11/);
  assert.match(html, /title="https:\/\/x\.test\/race\/KNS-267-004"/);
});

test("share panel copy button confirms success in its own label", () => {
  assert.match(renderPanel({ status: "copied" }), /コピーしました ✓/);
  assert.doesNotMatch(renderPanel(), /コピーしました ✓/);
});

test("share trigger is an icon button with an accessible name and a desktop label", () => {
  const html = renderToStaticMarkup(
    createElement(ShareRaceLink, { meetId: "KNS-267-004", state: null }),
  );
  assert.match(html, /aria-label="共有"/);
  assert.match(html, /<svg/);
  assert.match(html, /hidden lg:inline[^>]*>共有</);
  assert.match(html, /aria-label="閉じる"/);
  assert.doesNotMatch(html, />[^<]*閉じる[^<]*</, "close button shows only the × icon");
});

test("share sheet has no inner dialog padding that counts as a backdrop tap", () => {
  const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  const block = css.match(/\.share-dialog \{[^}]*\}/)?.[0] ?? "";
  assert.match(block, /padding: 0;/);
});
