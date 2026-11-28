import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FirstLapToggle } from "../components/FirstLapToggle";

const render = (hidden: boolean, hiddenByDefault: boolean) =>
  renderToStaticMarkup(
    createElement(FirstLapToggle, { hidden, hiddenByDefault, onToggle: () => {} }),
  );

test("says lap 1 is hidden on purpose and why when hidden by default", () => {
  const html = render(true, true);
  assert.match(html, /1周目を非表示にしています/);
  assert.match(html, /スタート位置の関係で、ほかの周と長さが大きく違うためです/);
  assert.match(html, /1周目を表示/);
});

test("a manually hidden lap 1 has no outlier reason", () => {
  const html = render(true, false);
  assert.match(html, /1周目を非表示にしています/);
  assert.doesNotMatch(html, /スタート位置の関係/);
});

test("a shown lap 1 offers to hide it", () => {
  const html = render(false, true);
  assert.doesNotMatch(html, /非表示にしています/);
  assert.match(html, /1周目を隠す/);
});
