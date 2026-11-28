import assert from "node:assert/strict";
import test from "node:test";
import { splitOfficialPositionLabel } from "../lib/officialPositionLabel";

test("splits a numbered official label into the rank and its note", () => {
  assert.deepEqual(splitOfficialPositionLabel("11 (80%Out)"), { position: "11", note: "80%Out" });
  assert.deepEqual(splitOfficialPositionLabel("2 80%Out"), { position: "2", note: "80%Out" });
  assert.deepEqual(splitOfficialPositionLabel("2 LapOut"), { position: "2", note: "LapOut" });
  assert.deepEqual(splitOfficialPositionLabel("5（80%Out）"), { position: "5", note: "80%Out" });
});

test("keeps a label without a leading rank as the note only", () => {
  assert.deepEqual(splitOfficialPositionLabel("OPEN"), { position: null, note: "OPEN" });
  assert.deepEqual(splitOfficialPositionLabel("7"), { position: "7", note: null });
});
