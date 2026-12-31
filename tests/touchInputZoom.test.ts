import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("touch devices never get text fields small enough for iOS to zoom in", () => {
  const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.match(
    css,
    /@media \(pointer: coarse\) \{\s*input:not\([^{]*\),\s*textarea,\s*select \{\s*font-size: 16px;/,
  );
});
