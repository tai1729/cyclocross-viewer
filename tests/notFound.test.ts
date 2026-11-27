import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import NotFound from "../app/not-found";

test("root not-found page renders the missing-page message and return link", () => {
  const html = renderToStaticMarkup(createElement(NotFound));

  assert.match(html, /ページが見つかりませんでした/);
  assert.match(
    html,
    /指定されたページは存在しないか、移動した可能性があります。/,
  );
  assert.match(html, /href="\/"/);
  assert.match(html, /大会一覧へ戻る/);
  assert.match(html, /min-h-11/);
  assert.match(html, /focus-visible:ring-3/);
});
