import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  HOME_FILTER_STORAGE_KEY,
  readHomeFilter,
  writeHomeFilter,
} from "../lib/homeFilterStorage";

function storageWith(value: string | null): Pick<Storage, "getItem"> {
  return { getItem: (key) => (key === HOME_FILTER_STORAGE_KEY ? value : null) };
}

test("home filter storage uses the agreed key", () => {
  assert.equal(HOME_FILTER_STORAGE_KEY, "ajocc:home-filter");
});

test("readHomeFilter ignores missing, broken, or mistyped values", () => {
  assert.equal(readHomeFilter(null), null);
  assert.equal(readHomeFilter(storageWith(null)), null);
  assert.equal(readHomeFilter(storageWith("{bad")), null);
  assert.equal(readHomeFilter(storageWith('{"season":1}')), null);
  assert.equal(readHomeFilter(storageWith('{"season":"2026-27"}')), null);
});

test("readHomeFilter returns a stored season and series", () => {
  assert.deepEqual(
    readHomeFilter(storageWith('{"season":"2026-27","series":"関西"}')),
    { season: "2026-27", series: "関西" },
  );
});

test("readHomeFilter survives a storage that throws", () => {
  const throwing: Pick<Storage, "getItem"> = {
    getItem: () => {
      throw new Error("SecurityError");
    },
  };
  assert.equal(readHomeFilter(throwing), null);
});

test("writeHomeFilter stores JSON and swallows storage errors", () => {
  const saved: Record<string, string> = {};
  writeHomeFilter(
    { setItem: (key, value) => void (saved[key] = value) },
    { season: "2026-27", series: "関西" },
  );
  assert.deepEqual(JSON.parse(saved[HOME_FILTER_STORAGE_KEY]), {
    season: "2026-27",
    series: "関西",
  });
  assert.doesNotThrow(() =>
    writeHomeFilter(
      {
        setItem: () => {
          throw new Error("QuotaExceededError");
        },
      },
      { season: "", series: "" },
    ),
  );
  assert.doesNotThrow(() => writeHomeFilter(null, { season: "", series: "" }));
});

test("MeetSelector keeps filters out of Next navigation", () => {
  const source = readFileSync(
    new URL("../components/MeetSelector.tsx", import.meta.url),
    "utf8",
  );
  assert.doesNotMatch(source, /router\.push\(/);
  assert.doesNotMatch(source, /router\.replace\(/);
  assert.match(source, /writeHomeFilter\(/);
});
