import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("mobile tab panels fade in briefly and stop moving for reduced motion", () => {
  const panels = read("components/SwipeTabPanels.tsx");
  assert.match(panels, /key=\{tab\}/);
  assert.match(panels, /animate-in fade-in/);
  assert.match(panels, /motion-reduce:animate-none/);
  assert.match(panels, /prefers-reduced-motion: reduce/);
});

test("chart tabs show press feedback and fade their panels", () => {
  const tabs = read("components/ChartTabs.tsx");
  const trigger = tabs.slice(tabs.indexOf("<TabsTrigger"), tabs.indexOf("</TabsTrigger>"));
  assert.match(trigger, /active:bg-muted/);
  assert.equal((tabs.match(/<TabsContent value="[^"]+" className=\{CHART_PANEL_MOTION\}/g) ?? []).length, 5);
  assert.match(tabs, /const CHART_PANEL_MOTION =\s*"[^"]*animate-in fade-in[^"]*motion-reduce:animate-none/);
});
