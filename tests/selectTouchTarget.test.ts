import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

test("select options grow to a 44px touch target on coarse pointers", () => {
  const source = readFileSync(new URL("../components/ui/select.tsx", import.meta.url), "utf8");
  const item = source.slice(source.indexOf("function SelectItem"));
  assert.match(item, /pointer-coarse:min-h-11/);
});
