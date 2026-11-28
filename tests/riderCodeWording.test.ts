import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("rider identifiers are called AJOCCコード, not 選手ID", () => {
  for (const file of [
    "components/RaceResultsTable.tsx",
    "components/RiderDiscovery.tsx",
    "components/feedback/FeedbackForm.tsx",
  ]) {
    const source = read(file);
    assert.doesNotMatch(source, /選手ID|名前・ID/, file);
  }
  assert.match(read("components/RaceResultsTable.tsx"), /AJOCCコード/);
  assert.match(read("components/RiderDiscovery.tsx"), /AJOCCコード/);
});

test("race header no longer says it is not the official result", () => {
  assert.doesNotMatch(read("components/RaceHeader.tsx"), /公式リザルトではありません/);
});
