# SEO-RESULT-1 — search discovery and official result links

Status: COMPLETE — approved bounded viewer change implemented, verified,
independently reviewed, and deployed to Production

## Task graph

1. **SEO-RESULT-1-DESIGN — product source and audit — COMPLETE**
   - Record the approved SEO and official-source-link semantics in the four
     standard documents without replacing existing uncommitted history.
2. **SEO-RESULT-1-METADATA — crawlable page content — COMPLETE**
   - Keep the home route server rendered for static descriptive content and
     move its existing interactive data flow into a client component.
   - Add root and meet-specific metadata, plus a sitemap and robots response.
3. **SEO-RESULT-1-SOURCE-LINK — selected category source — COMPLETE**
   - Build a safe official AJOCC result URL from the active race's numeric ID.
   - Add an accessible, mobile-visible `公式リザルト` link beside the existing
     GitHub JSON link and retain the existing non-official analysis note.
4. **SEO-RESULT-1-TESTS — regression coverage — COMPLETE**
   - Cover metadata text, route generation, sitemap entries, robots sitemap
     reference, URL validation, selected-category link rendering, and mobile
     visibility.
5. **SEO-RESULT-1-VERIFY — integration and independent review — COMPLETE**
   - Run `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build`, and
     `git diff --check`; inspect rendered HTML and responsive behavior, then
     obtain reviewer PASS.

## Boundaries

- Allowed product files: `app/layout.tsx`, `app/page.tsx`,
  `app/race/[meetId]/page.tsx`, new home/sitemap/robots modules,
  `components/HomeExperience.tsx`, `components/MeetSelector.tsx`,
  `components/RaceHeader.tsx`, `lib/raceMetadata.ts`, `lib/seoMetadata.ts`,
  `eslint.config.mjs` for generated-output exclusion, focused tests, and the
  four standard product documents.
- Do not edit the sibling collector, change JSON contracts, add dependencies,
  alter race analysis, or remove/restore unrelated dirty files.

## Verification record

- `npm test`: PASS, 238 tests.
- `npx tsc --noEmit`: PASS.
- `npm run lint`: PASS; ESLint excludes generated `.vercel/**` output.
- `npm run build`: PASS; `/`, `/robots.txt`, and `/sitemap.xml` generated.
- `git diff --check`: PASS.
- Production-build HTML inspection: the home title and descriptive `h1` are
  present in the server-rendered document. The generated sitemap contains 221
  URLs (home plus 220 current meets), and robots.txt points to that sitemap.
- Browser smoke on a current meet: the selected `CK3` category links to the
  official AJOCC page for race ID `28754`; selecting `CK2` updates the link to
  race ID `28748`. At 320px and 390px viewports, the link remains visible with
  a 44px target and the document has no horizontal overflow.
- Independent reviewer: PASS.
- Production deployment: PASS. Vercel deployment `dpl_vBNmgVLf6JftxrgoAADDyFKhzJHc`
  is `READY` on the Production target and serves
  `https://ajocc-laptime-viewer.vercel.app/` (also aliased to
  `cyclocross-viewer.vercel.app` and `ajocc-laptime-viewer-tai1729.vercel.app`).
  It was created from a local CLI upload; Vercel records `main` at
  `34e8628dff89955f0a7919a08d409a0ff32748ff` as its Git metadata.
- Production smoke: PASS. The home serves its expected title and descriptive
  `h1`; a current meet route serves its data-derived title, description, and
  canonical URL; `sitemap.xml` contains 221 URLs and `robots.txt` points to it.
  In the live race page, CK3 links to official race `28754`, and selecting CK2
  updates the link to race `28748`; both use a new tab with safe external-link
  attributes. Vercel reported no Production error logs for the preceding hour,
  and no log drains are configured.
- `.vercelignore` excludes local agent state, documentation, tests, and output
  artifacts from Vercel uploads.

---

# LAP-RANK-1 — per-lap lap-time ranking chart

Status: COMPLETE — full-race lap-time ranking implemented, verified, independently reviewed, and deployed to Production

## Task graph

1. **LAP-RANK-1-DATA — full-field measured-lap ranking — COMPLETE**
   - Rank valid measured lap times per lap across the full race field, then
     return ranks only for the displayed selected/comparison riders.
   - Extend chart detail so the `lap-rank` metric reports that same rank and
     never labels checkpoint rank as lap-time rank.
   - Preserve sparse values, same-lap-only ranking, ties (`1, 1, 3`), and
     source data.

2. **LAP-RANK-1-CHART — chart tab, plot, and URL restore — COMPLETE**
   - Add `lap-rank` to the existing chart-tab URL value and chart reading guide.
   - Feed the full race roster into lap-rank calculations while retaining the
     selected/comparison riders as the plotted series.
   - Keep the integer reversed rank axis, step lines, selected-lap detail,
     current comparison controls, and URL history behavior.

3. **LAP-RANK-1-REGRESSION — observable behavior — COMPLETE**
   - Prove that undisplayed race riders affect both chart and selected-lap
     ranks, while remaining absent from chart lines and detail rows.
   - Cover rank ordering, ties, missing/invalid laps, transformed analysis
     values, tab semantics, and URL round-trip.
   - Cover sparse/empty rendering and visible mobile labels.

4. **LAP-RANK-1-VERIFY — integration and review — COMPLETE**
   - Run focused tests, `npm test`, `npx tsc --noEmit`, `npm run lint`,
     `npm run build`, and `git diff --check`.
   - Smoke chart selection and URL restoration with representative data; check
     1440px, 390px, and 320px widths for clipping or page overflow.

- Independent review of the full-field correction: PASS.

## LAP-RANK-1 full-race correction verification

- `npm test`: PASS, 229 tests.
- `npx tsc --noEmit`: PASS.
- `npm run lint`: PASS.
- `npm run build`: PASS.
- `git diff --check`: PASS.
- Production-build browser smoke: the guide says the ranking population is all
  race riders. The sample chart plots only the selected/comparison riders, with
  the Y axis extending to their full-field ranks. For lap 1 the selected rider
  displays 1st and comparison riders display 4th and 5th; the other race
  riders affect those ranks without appearing as chart lines or detail rows.
- Independent reviewer: PASS.
- The user requested Production deployment on 2026-11-08. Vercel reports the
  deployment READY at `https://ajocc-laptime-viewer.vercel.app/`.

## LAP-RANK-1 Production deployment (2026-11-08)

- Vercel deployment: `dpl_2UV4khJtkFqn9mGF3m9D98718XLk`, target Production,
  status READY. Aliases include `https://ajocc-laptime-viewer.vercel.app/`.
- Vercel's remote Next.js 16.3.3 build completed successfully in about 21
  seconds. The public race route returned HTTP 200.
- Browser smoke on the deployed route selected `ラップ順位` and showed the
  guide ranking valid measured laps across all race riders. For lap 1, the
  selected rider displayed 1位 and the two comparison riders displayed 4位
  and 5位. The chart key still contained only those three displayed riders.
- The Production error-log query for the preceding hour returned no entries.
- Deployment source was a temporary local snapshot based on HEAD
  `34e8628` plus the working-tree changes. No Git commit or push was made, so
  Vercel did not attach a Git commit SHA to this deployment.

## LAP-RANK-1 initial comparison-group implementation record

This record documents the initial implementation before the user's 2026-11-08
clarification that lap-time ranks must use the full race field. Its checks do
not verify the corrected ranking population.

- `npm test`: PASS, 226 tests.
- `npx tsc --noEmit`: PASS.
- `npm run lint`: PASS.
- `npm run build`: PASS.
- `git diff --check`: PASS.
- Production-build browser smoke: the `lap-rank` deep link restored the new
  tab; switching to `順位` and back updated the URL and selected tab. The
  selected-lap details showed lap-time ranks for the selected and comparison
  riders. At 320px, 390px, and 1440px viewport widths, the page and all five
  tab labels fit without horizontal page overflow. Browser console errors: 0.
- Independent reviewer: PASS.
- Scope: local implementation and verification only; no commit, push, or
  deployment was requested or performed.

## File boundary

- Product code: `lib/dataTransform.ts`, `lib/urlState.ts`,
  `lib/chartReadingGuide.ts`, `components/ChartTabs.tsx`,
  `components/ChartDetailPanel.tsx`, and the new
  `components/LapTimeRankChart.tsx`.
- Tests: focused data-transform, chart, chart-tab/guide, and URL-state tests.
- Documentation: `docs/DESIGN.md`, `docs/PRODUCT.md`,
  `docs/IMPLEMENTATION_PLAN.md`, and `docs/SPEC_AUDIT.md`.
- Do not modify the collector, source payloads, dependencies, routes, or
  existing unrelated working-tree changes.

# IRREGULAR-LAP-1 — race-agnostic automatic clear-outlier checkpoint correction

Status: COMPLETE — automatic clear-outlier detection deployed to Production

## Task graph

1. **IRREGULAR-LAP-1-SPEC** — DONE. The user chose automatic detection and
   correction for obvious outliers because manual judgment is limited.
2. **IRREGULAR-LAP-1-DOCS** — DONE. Record conservative detection, alignment,
   and fallback semantics before changing product code.
3. **IRREGULAR-LAP-1-DETECTOR** — DONE. Derive a robust race-level
   typical lap time; detect extreme durations; correct only a unique adjacent
   lap alignment supported by cumulative time and the full rider sequence.
   Remove a tiny duplicate-like checkpoint only when subsequent records
   consistently align one lap earlier.
4. **IRREGULAR-LAP-1-CONSUMERS** — DONE. Feed aligned checkpoints to
   rank/gap/lap/pace charts, details, race-story analysis, and summaries while
   preserving official results and source data.
5. **IRREGULAR-LAP-1-VERIFY-DEPLOY** — DONE. Added regressions for the
   corrected race, clear and ambiguous candidates, unaffected riders,
   ordinary races, late-start records, and raw result rows; all required
   checks and independent review passed, then Production and the public race
   route were verified.

## Boundaries

- Allowed product files: `lib/dataTransform.ts`,
  `lib/supportingPresentation.ts`, the existing chart/detail/summary components,
  `components/RaceViewer.tsx`, and focused tests.
- Update `docs/DESIGN.md`, `docs/PRODUCT.md`, `docs/IMPLEMENTATION_PLAN.md`, and
  `docs/SPEC_AUDIT.md` without rewriting historical records.
- Do not change the collector, public source data, routes, URL state, shared
  data contracts, official final positions, or dependencies. Preserve the
  existing LAP-CHART first-lap display adjustment in the production release.
- Do not hard-code race/rider IDs as irregularity rules. Apply the detector to
  all races and adjust only riders whose extreme lap interval has a unique,
  monotonic, cumulative-time-supported mapping to an adjacent race lap. Leave
  ambiguous candidates unchanged.
- Recompute derived per-lap rank from cumulative time across the aligned field
  only when that race has an automatic correction. Calculate gaps at aligned
  matching laps. Do not mutate source records or official result rows.

## Required verification

- `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build`, and
  `git diff --check` must pass.
- Verify automatic correction for the target pattern, refusal to correct
  ambiguous outliers, aligned ranks/gaps, unchanged raw records, official
  positions, non-target riders, and ordinary races. Confirm the production
  alias resolves to a deployment containing automatic correction and the
  existing LAP-CHART first-lap display adjustment.

Verification outcome: the deployment worktree passed 219 tests,
`npx tsc --noEmit`, `npm run lint`, `npm run build`, and `git diff --check`;
the integrated main worktree passed 220 tests and the same checks, and the
independent reviewer returned PASS. The initial automatic-only deployment
`dpl_Ecovo3CAgfgXuRtJLWELPWeU2Dn5` was superseded after its smoke check exposed
that it omitted the existing LAP-CHART presentation. Final Production
deployment `dpl_4H8Wam6AVPdd368XG6TXJSMfM1jF` is READY and aliased to
`https://ajocc-laptime-viewer.vercel.app/`. On category race `28320`, the page
names 麻生 裕也 and 谷田 映広 as automatically corrected; the rank chart keeps
the selected leader in 1st while comparison riders remain behind, and the gap
chart compares cumulative times on aligned laps. The results table still
shows 麻生 in 2nd with `-1周`. The same deployment retains the first-lap chart
adjustment: on `/race/CCS-256-003?category=27834`, the chart omits lap 1 with an
explanation while the lap-1 detail remains `10:29`. The original lap-7 URL was
restored after the smoke check.

---

# RESULT-AVAILABILITY-1 — collect results through two days after a race

Status: IMPLEMENTED AND DEPLOYED — D+2 coverage active in Cloudflare Production

## Task graph

1. **RESULT-AVAILABILITY-1-SPEC** — DONE. Cover race day plus the following
   two JST calendar dates, deduplicate overlapping windows, retain the hourly
   Cron, and document that an open viewer page needs a reload.
2. **RESULT-AVAILABILITY-1-WORKER** — DONE. Extend the date-window calculation
   and test D+2 dispatch, D+3 skip, and overlap deduplication.
3. **RESULT-AVAILABILITY-1-DOCS** — DONE. Record the behavior in the product,
   design, implementation plan, and specification audit.
4. **RESULT-AVAILABILITY-1-VERIFY-AND-DEPLOY** — DONE. All local checks passed;
   the collector change is published, and Cloudflare Production shows the
   deployed commit and existing hourly Cron configuration.

## Boundaries

- Collector changes are limited to
  `infra/cloudflare-collector-trigger/src/logic.js`, its focused tests, and
  the Worker README.
- Viewer changes are limited to the four standard product documents. Do not
  modify viewer product code or upstream data contracts.
- Keep the existing hourly Cron expression and collector workflow unchanged;
  do not change secrets, scraping behavior, or unrelated dirty viewer files.

## Required verification

- Worker: `npm test`.
- Collector: `npm test`, `npm run typecheck`, and `git diff --check`.
- Viewer: `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build`, and
  `git diff --check`.
- Confirm D0/D+1/D+2 are covered, overlapping windows are unique, and the
  once-hourly Cron configuration remains unchanged.

## Completion evidence

- Worker: `npm test` — PASS (13 tests); cases cover D0-D+2, overlapping
  windows, dispatch on D+2, skip on D+3, and hourly slot deduplication.
- Collector: `npm test` — PASS (63 tests); `npm run typecheck` — PASS;
  `git diff --check` — PASS.
- Viewer: `npm test` — PASS (211 tests); `npx tsc --noEmit` — PASS;
  `npm run lint` — PASS; `npm run build` — PASS; `git diff --check` — PASS.
- Production: commit `42194ece` is active at 100% as Worker version
  `43ac6f03`; Cloudflare shows `0 * * * *` UTC and 24 invocations with 0
  errors in the last 24 hours. The first post-deploy D+2 run was not yet
  observed. Viewer source and data contracts were not changed.

---

---

# CATEGORY-ORDER-1 — official race-category priority

Status: IMPLEMENTED AND PUBLISHED — target meet metadata is ME1-first, all
required local checks passed, and the production viewer was verified.

## Task graph

1. **CATEGORY-ORDER-1-COLLECTOR** — Assign stable official priority to known
   category labels and preserve source-relative order for unknown labels.
2. **CATEGORY-ORDER-1-DATA** — Regenerate current-season discovery metadata,
   collect missing race JSON for refreshed current-season meets, and confirm
   `MMJ-267-002` starts with `ME1` and all refreshed categories can load data.
3. **CATEGORY-ORDER-1-DOCS** — Record the ordering/default behavior and the
   existing stale-rider behavior when a category is omitted.
4. **CATEGORY-ORDER-1-VERIFY** — Run collector and viewer checks, inspect the
   generated diff, and review that existing unrelated work is preserved.

## Boundaries

- Collector changes are limited to category ordering in `scripts/discover.ts`
  and focused discovery tests; generated discovery and target race artifacts
  may change only through collector commands.
- Viewer changes are documentation-only. `RaceViewer` continues to use the
  collector's `order` field and its existing URL validation.
- Preserve the existing uncommitted LAP-CHART work in the viewer and leave the
  collector's schedule retry implementation untouched.
- Publish the collector metadata and race JSON; do not include the unrelated
  viewer LAP-CHART work in a Vercel code deployment.

## Required verification

- Collector: `npm test`, `npm run typecheck`, and `git diff --check`.
- Viewer: `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build`, and
  `git diff --check`.
- Confirm the target meet's generated order and `ME1` default.
- Publish collector changes to `origin/main` and verify production category
  default, option order, and explicit MM2+3 rider selection.

## Completion evidence

- Collector: `npm test` — PASS (63 tests); `npm run typecheck` — PASS;
  `git diff --check` — PASS.
- Discovery: `npm run discover -- --season 2026-27 --force` — PASS;
  `MMJ-267-002` now has all 12 recognized categories in the approved order,
  starting with race `28139` / `ME1`.
- Target data: `npm run collect -- --meet MMJ-267-002` collected three
  missing target race files (`28144`, `28145`, `28146`). Its inventory pass
  exposed 21 missing race files in two other current-season meets refreshed by
  discovery; `npm run collect -- --meet CXK-267-002 --meet MMJ-267-001`
  collected those as well. The final inventory has zero failures, and all
  category race files exist for all three refreshed meets. One unrelated
  `CXK-267-001` missing-category discovery record was non-blocking.
- Viewer: `npm test` — PASS (211 tests); `npx tsc --noEmit` — PASS;
  `npm run lint` — PASS; `npm run build` — PASS; `git diff --check` — PASS.
- Production: collector commit `bba1669` is on `origin/main`; remote `meets.json`
  and target race JSON fetch successfully. The live viewer shows `ME1` first,
  displays the official 12-class order, and retains 荒木 肇 when opened with
  `category=28131`. No Vercel code deployment was required because the viewer
  reads these collector files at runtime.

---

# LAP-CHART-1 — inflated first-lap lap-chart presentation

Status: IMPLEMENTED — Production release included in IRREGULAR-LAP-1 final
deployment and verified.

## Task graph

1. **LAP-CHART-1-DESIGN** — DONE. Resolve a race-wide, conservative signal
   for start-section-inflated first laps and keep raw values unchanged.
2. **LAP-CHART-1-TRANSFORM** — DONE. Add the pure presentation classifier and
   regression tests for positive, normal, isolated-outlier, and sparse cases.
3. **LAP-CHART-1-UI** — DONE. Omit only first-lap series values in
   `LapTimeChart`, preserve the official lap axis and detail selection, and
   show an explanatory note.
4. **LAP-CHART-1-VERIFY** — DONE. Run the complete viewer test, typecheck,
   lint, production build, diff check, and local target-race browser smoke.

## Boundaries

- Allowed product files: `lib/dataTransform.ts`, `components/ChartTabs.tsx`,
  `components/LapTimeChart.tsx`, the focused transform/chart tests, and the
  four standard product documents.
- Do not change upstream JSON contracts, collector code, raw measurements,
  route/query state, ranking/gap/pace formulas, lap-detail semantics, or
  unrelated dirty files.

## Required verification

- `npm test` — PASS (209 tests).
- `npx tsc --noEmit` — PASS.
- `npm run lint` — PASS.
- `npm run build` — PASS.
- `git diff --check` — PASS.
- Local target-race browser smoke — PASS: lap 1 is omitted from the chart
  series with an explanation, while lap-1 detail still shows `10:29`.
- Production smoke — PASS on final deployment
  `dpl_4H8Wam6AVPdd368XG6TXJSMfM1jF`: lap-1 chart adjustment and raw `10:29`
  lap detail are both present.

---

# Hourly external collector trigger implementation plan

Status: IN PROGRESS — deployed; first live Cron verification pending

## Task graph

1. **TRIGGER-SPEC** — DONE. Record the hourly Cloudflare trigger, race-day plus
   following-day coverage, GitHub queue behavior, metadata ownership, and
   rollback boundary in the dated specification.
2. **STANDARD-DOCS** — DONE. Update the current design, implementation plan,
   and specification audit before code changes.
3. **COLLECTOR-SCHEDULE** — DONE. Remove the generated GitHub collection
   schedule, retain manual dispatch, stop the monthly updater from rewriting
   that workflow, and enable the bounded GitHub Actions queue.
4. **CLOUDFLARE-TRIGGER** — DONE. Change the Worker to an hourly Cron
   Trigger, preserve race-day/next-day selection, and test hourly dispatch and
   duplicate protection.
5. **VERIFY-AND-CUTOVER** — IN PROGRESS. Collector/Worker tests, typecheck,
   local scheduled-handler verification, deployment, dispatch enablement, old
   schedule removal, successful manual workflow #23, and metadata verification
   are DONE. The first live hourly Cron event remains to be observed.

## Boundaries

- Collector: `scripts/updateSchedule.ts`, `.github/workflows/collect.yml`,
  `.github/workflows/update-schedule.yml`,
  `infra/cloudflare-collector-trigger/`, and focused tests.
- Viewer: current design/plan/audit documents only; product code and public
  data contracts remain unchanged.
- Do not change routes, URL state, `MeetEntry`/`RaceResult` contracts, race
  analysis, existing race-header freshness, dependencies, or unrelated dirty
  files.

## Required verification

- Collector: `npm test`, `npx tsc --noEmit`, and `git diff --check`.
- Worker: `npm test`, local `wrangler dev --test-scheduled`, and deployed Cron
  configuration verification.
- Viewer: existing metadata behavior remains covered by the previous release;
  no viewer product code changes are planned for this cutover.

---

# RACE-STORY-1 bounded implementation plan

Status: COMPLETE — all required verification and independent review passed

## Task graph

1. **RACE-STORY-1-SPEC** — DONE. The pure-analysis thresholds, wording, and
   no-evidence fallback are resolved in `docs/SPEC_AUDIT.md`.
2. **RACE-STORY-1-TRANSFORM** — DONE. Add a pure `lib/dataTransform.ts` helper and
   observable tests for cohort selection, rank facts, trend verdicts, DNF,
   opaque annotated ranks, short races, and sparse/invalid inputs.
3. **RACE-STORY-1-UI** — DONE. Extend `SummaryCard` with the responsive race-story
   section beneath its existing three metrics and pass the pure result from
   `RaceViewer`.
4. **RACE-STORY-1-DOCS** — DONE. Update the product behavior and closeout records.
5. **RACE-STORY-1-VERIFY** — DONE. `npm test` (191 tests), typecheck, lint,
   build, diff check, local browser smoke, and independent review passed.

## Boundaries

- Allowed product files: `lib/dataTransform.ts`, `components/SummaryCard.tsx`,
  `components/RaceViewer.tsx`, and focused tests.
- Do not change routes, URL state, data-source contracts, collector data,
  chart formulas/rendering, existing lap-summary semantics, dependencies, or
  unrelated dirty files.
- Required checks: `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run
build`, and `git diff --check`.

## RACE-STORY-1B correction tasks

Status: COMPLETE — independent review passed; production smoke verified

1. DONE — Bound the pure story transform to the last rank movement and require
   same-lap cumulative-gap relevance.
2. DONE — Add focused cases for a settled leader, a non-leader's distant late
   sprint, and distant cumulative-gap peers; update the product behavior
   record.
3. DONE — Typecheck, lint, build, diff check, independent review, production
   deployment, and production smoke verification.

## RACE-STORY-1C wording correction tasks

Status: COMPLETE — independent review and production smoke verified

1. DONE — Replace latter-half wording with neutral comparison-interval
   wording.
2. DONE — Separate conflicting pace and rank facts, with an explicit
   no-cause statement; protect this behavior with regression tests.
3. DONE — Run validation, independent review, deployment, and production
   smoke.

## RACE-STORY-1D phase summary tasks

Status: COMPLETE — independent review and production smoke verified

1. DONE — Split six-or-more-checkpoint rider stories by observed record count
   and retain the whole-race story for five or fewer checkpoints.
2. DONE — Render phase rank ranges and independently measured pace, with
   focused transform and presentation regression tests.
3. DONE — Run validation, independent review, deployment, and production
   smoke.

---

# Historical implementation plan — UX3-5

Status: ARCHIVED — historical implementation record. Current project status:
PUBLIC RELEASED in Production as of 2026-09-12.

## Task graph

### UX3-5-SPEC — Evidence-backed design and specification audit

- Status: DONE — re-audited by two independent spec auditors
- Objective: record the UX3-4 source-of-truth findings, exact boundaries,
  acceptance criteria, and verification plan before code changes.
- Files: `docs/DESIGN.md`, `docs/IMPLEMENTATION_PLAN.md`,
  `docs/SPEC_AUDIT.md`.
- Do-not-change: product code, source review evidence, unrelated user changes.
- Acceptance: two independent specification audits complete; every legitimate
  ambiguity is resolved in the project documents; `docs/SPEC_AUDIT.md` ends
  exactly with `STATUS: CLEAR`.
- Verification: document review and `git diff --check`.

### UX3-5-RECHECK — Current-tree overlap and direct regression fixes

- Status: READY
- Objective: compare the committed UX3-5 implementation with the current
  tree, preserve unrelated UX3-7R edits, and correct only direct MR-01–03
  regressions found during the audit.
- Files: only directly affected UX3-5 component/test/report hunks.
- Dependencies: UX3-5-SPEC.
- Do-not-change: UX3-7R-only layout, results, disclosure, or feedback changes;
  UX3-4 evidence; URL/state/data contracts.
- Acceptance: the active guide remains visible at 320px-class widths; all-mode
  aggregation and bounded tooltip rules match the resolved design; no unrelated
  dirty hunk is staged.
- Verification: targeted tests, browser checks, and `git diff --check`.

### UX3-5-CHART-STYLES — MR-01 series identification

- Status: DONE
- Objective: give context series deterministic categorical colors while
  preserving primary/fixed roles and add crowded-mode name/value exposure.
- Files: `lib/chartSeriesStyles.ts`, `components/RoleAwareTooltip.tsx`,
  `components/ChartTabs.tsx`, `tests/chartSeriesStyles.test.ts`.
- Dependencies: UX3-5-SPEC.
- Do-not-change: rider ordering, comparison limits, data transforms, URL state,
  chart formulas, or selection callbacks.
- Acceptance: every unique displayed rider is text-identifiable once in the
  crowded key; bounded non-`all` crowded tooltips expose valid context names;
  `all`/large datasets retain aggregate tooltip safety; context colors are
  deterministic by displayed order; the key wraps on mobile.
- Verification: targeted style tests plus full test/typecheck/lint/build.

### UX3-5-READING-GUIDE — MR-02/MR-03 terminology and direction

- Status: DONE
- Objective: centralize and expose the four metric explanations, including the
  `周回差`/`-1周` distinction and direction/sign semantics.
- Files: `lib/chartReadingGuide.ts`, `components/ChartTabs.tsx`,
  `components/ChartDetailPanel.tsx`, `tests/chartReadingGuide.test.ts`.
- Dependencies: UX3-5-SPEC.
- Do-not-change: numeric calculations, chart axes, step/linear rendering,
  metric URL keys, and lap selection behavior.
- Acceptance: active-tab guides state rank/lap direction and selected-rider
  difference signs; pace explicitly says single-lap time difference and
  distinguishes result `-1周`.
- Verification: guide unit tests plus browser text/interaction checks.

### UX3-5-REPORT — Implementation and regression record

- Status: DONE
- Objective: create `docs/user-testing/ux3-5-limited-scope-implementation.md`
  with MR-01–03 acceptance results, POS-01–05 protection, browser results,
  automated checks, deferred findings, and remaining Human status.
- Files: report only.
- Dependencies: UX3-5-CHART-STYLES, UX3-5-READING-GUIDE, verification.
- Do-not-change: UX3-4 report and all source review files.
- Acceptance: report records no external Human completion and no scope creep.
- Verification: Markdown structure, links, and `git diff --check`.

### UX3-5-VERIFY — Full validation, browser review, commit, and push

- Status: IN_PROGRESS — automated validation and independent review pending
- Objective: run all repository checks, browser verification at requested
  sizes/flows, independent reviewer, then commit and push only UX3-5 changes.
- Dependencies: UX3-5-REPORT.
- Do-not-change: unrelated existing user changes and UX3-4 evidence.
- Acceptance: tests, typecheck, lint, build, browser verification, and reviewer
  PASS; commit message `feat(ux): implement UX3-5 prioritized review fixes`.
- Verification: commands in `docs/DESIGN.md` and browser evidence in report.

## UX3-5 dependency order

```text
UX3-5-SPEC
  -> UX3-5-RECHECK
  -> UX3-5-CHART-STYLES + UX3-5-READING-GUIDE
  -> UX3-5-REPORT
  -> UX3-5-VERIFY -> reviewer -> commit/push
```

---

# UX3-1C historical implementation plan

Status: COMPLETE — code implemented; production provider configuration required

## Task graph

### UX3-1C-SPEC — Specification audit and resolution

- Status: DONE
- Objective: Audit the four UX3-1B source documents and current app against
  the current design entry, identify only implementation-significant
  ambiguity, and record resolutions in `docs/DESIGN.md` and
  `docs/SPEC_AUDIT.md`.
- Scope: documentation only.
- Dependencies: none.
- Do-not-change: product code, tests, provider configuration, Human Field Test
  status, and historical documents.
- Acceptance: two independent `spec_auditor` reports are collected, every
  legitimate question is resolved in project documents, and
  `docs/SPEC_AUDIT.md` ends with exactly `STATUS: CLEAR`.
- Verification: document review and `git diff --check`.

### UX3-1C-SCHEMA — Canonical schema and context boundary

- Status: DONE
- Objective: Implement the canonical `FeedbackSubmission`, bounded validation,
  allowlisted URL context builder, browser normalization, snapshot helpers,
  and unit tests.
- Files: `lib/feedback/feedbackSchema.ts`, `lib/feedback/context.ts`,
  `tests/feedbackSchema.test.ts`, `tests/feedbackContext.test.ts`.
- Dependencies: UX3-1C-SPEC.
- Do-not-change: existing URL/data contracts, chart logic, and provider code.
- Acceptance: all schema/context cases in the user brief pass; forbidden data
  is absent; no new dependency is required.
- Verification: targeted feedback tests and TypeScript.

### UX3-1C-PROVIDER — Server endpoint and Basin adapter

- Status: DONE
- Objective: Implement a server-only POST route with method/content/body
  checks, honeypot, canonical validation, generic failure mapping, and a
  provider-neutral Basin adapter with no secret in client code.
- Files: `app/api/feedback/route.ts`, `lib/feedback/provider.ts`,
  `tests/feedbackApi.test.ts`.
- Dependencies: UX3-1C-SCHEMA.
- Do-not-change: existing data-source and route contracts; no database,
  authentication, CAPTCHA, or new provider SDK.
- Acceptance: valid requests forward only canonical data; invalid,
  honeypot, missing env, 4xx, 5xx, timeout, and malformed responses never
  expose provider details or forward invalid payloads.
- Verification: mocked provider/API tests and TypeScript.

### UX3-1C-UI — Entry, route, form, and navigation preservation

- Status: DONE
- Objective: Implement responsive entry placement, `/feedback` page, form
  states, privacy copy, focus/live-region behavior, temporary context
  snapshot, and exact return URL preservation.
- Files: `app/layout.tsx`, `app/feedback/page.tsx`,
  `components/feedback/FeedbackEntry.tsx`,
  `components/feedback/FeedbackForm.tsx`, and focused feedback UI tests.
- Dependencies: UX3-1C-SCHEMA, UX3-1C-PROVIDER.
- Do-not-change: chart-first analysis workspace, rider sheet, Results,
  Lap Detail, global scroll/focus contracts, and mobile fixed-overlay rules.
- Acceptance: anonymous category+message submit, optional email, sending /
  success / error / retry, duplicate-click suppression, keyboard-only access,
  screen-reader announcements, and 320/390/desktop placement all work.
- Verification: UI tests, full tests, browser verification.

### UX3-1C-REPORT — Documentation and operational gate

- Status: DONE
- Objective: Create `docs/feedback/feedback-implementation-report.md` with
  architecture, schema, environment setup, privacy, retention procedure,
  browser evidence, reviews, known limitations, and deployment gate.
- Files: `docs/feedback/feedback-implementation-report.md`.
- Dependencies: UX3-1C-UI, UX3-1C-PROVIDER.
- Do-not-change: source-of-truth feedback decision documents except for
  contradiction records if required by audit.
- Acceptance: report distinguishes code-complete from production provider
  configuration and does not claim Human Field Test completion.
- Verification: document review.

### UX3-1C-VERIFY — Required checks, independent review, commit, and push

- Status: DONE
- Objective: Run all required automated/browser/security/privacy/UX checks,
  obtain reviewer PASS, then inspect, commit, and push intended changes.
- Dependencies: UX3-1C-REPORT.
- Do-not-change: secrets, unrelated worktree changes, and remote history.
- Acceptance: all applicable ACs pass, reviewer returns PASS, and normal push
  succeeds; if provider env is absent, final verdict is explicitly
  `UX3-1C IMPLEMENTATION COMPLETE — PRODUCTION CONFIG REQUIRED`.
- Verification: full command matrix plus browser evidence.

### UX3-1C-REV-1 — Honeypot client wiring

- Status: DONE
- Objective: Make the hidden honeypot value mutable to automated bot
  submission while keeping it out of normal keyboard and screen-reader flows,
  and include the actual value in the API request.
- Files: `components/feedback/FeedbackForm.tsx` and focused UI tests only.
- Dependencies: UX3-1C-UI.
- Do-not-change: canonical schema, provider contract, existing analysis UX,
  privacy policy, or Human Field Test status.
- Acceptance: a nonblank honeypot reaches the API as `website` and is accepted
  without a provider call; normal users cannot focus or see the field.
- Verification: focused UI/API tests, full required command matrix, and
  independent reviewer re-run.

## Execution order

```text
UX3-1C-SPEC
  -> UX3-1C-SCHEMA + UX3-1C-PROVIDER
  -> UX3-1C-UI
  -> UX3-1C-REPORT
  -> UX3-1C-VERIFY -> reviewer -> commit/push
```

# Historical implementation plans

Status: COMPLETE
Active implementation plan: None — Phase 2 Slice 8 is complete

Next planning gate: Phase 3 user-demand evidence; no implementation is
approved until a task-based user test or equivalent usage evidence is
available.

## Phase 2 Slice 8 task graph

### P2S8-1 - Pure metadata helpers and tests

- Status: DONE
- Objective: Add total timestamp formatting and safe collector source URL
  helpers with behavior tests.
- Scope: new `lib/raceMetadata.ts`, new `tests/raceMetadata.test.ts`.
- Dependencies: approved Slice 8 design and completed specification audit.
- Do-not-change: upstream types, fetch boundaries, React components, routes,
  and deployment configuration.
- Acceptance: valid JST formatting, invalid/empty timestamp fallback,
  encoded nonblank race IDs, and empty-ID link omission are tested.
- Verification: focused tests and full validation.

### P2S8-2 - Race header provenance and freshness UI

- Status: DONE
- Objective: Add the compact update/source/non-official metadata row to the
  existing race header.
- Scope: `components/RaceHeader.tsx` only.
- Dependencies: P2S8-1.
- Do-not-change: existing header summary, result table, analysis, loading/error,
  not-found, and chart behavior.
- Acceptance: valid and invalid metadata are understandable, the link is
  keyboard accessible and correctly labeled, and the row wraps at narrow
  widths without horizontal overflow.
- Verification: typecheck, lint, build, and browser smoke.

### P2S8-3 - Canonical documentation and closeout

- Status: DONE
- Objective: Record the shipped provenance boundary and verification evidence.
- Scope: `docs/PRODUCT.md`, `docs/DESIGN.md`, `docs/IMPLEMENTATION_PLAN.md`,
  `docs/SPEC_AUDIT.md`, and one dated history document.
- Dependencies: P2S8-1, P2S8-2, and verification.
- Do-not-change: historical documents, upstream contracts, and unrelated files.
- Acceptance: docs state that collector data is not claimed as official and
  `docs/SPEC_AUDIT.md` ends with exactly `STATUS: CLEAR`.
- Verification: documentation review and `git diff --check`.

### P2S8-4 - Full verification, independent review, commit, and push

- Status: DONE
- Objective: Run all required checks and browser smoke, obtain reviewer PASS,
  then commit and push the completed slice.
- Scope: tests, typecheck, lint, build, diff hygiene, browser smoke, reviewer,
  commit, and normal push.
- Dependencies: P2S8-3.
- Do-not-change: credentials, deployment configuration, historical docs, and
  unrelated user changes.
- Acceptance: all checks pass, reviewer returns `PASS`, and the commit reaches
  the configured upstream without force-pushing.

## Phase 2 Slice 8 verification evidence

- `npm.cmd test`: 54 tests passed.
- `npx.cmd tsc --noEmit`: passed.
- `npm.cmd run lint`: passed.
- `npm.cmd run build`: passed with Next.js 16.3.3/Turbopack.
- `git diff --check`: passed.
- Browser smoke on the local production-like dev page confirmed the JST
  metadata, exact collector GitHub href, visible non-official disclaimer, and
  unchanged not-found screen. The implementation smoke also covered desktop,
  320px, and 390px wrapping; the independent reviewer recorded that fixed
  viewport screenshots were not captured, leaving only a non-blocking visual
  verification risk.
- Independent reviewer result: `PASS`.

## Slice 8 execution order

```text
two spec auditors -> specification resolution -> P2S8-1 -> P2S8-2
  -> P2S8-3 -> P2S8-4
```

## Slice 8 resolved design decisions

- Use the existing `RaceResult.updatedAt`, displayed as collector data update
  time in JST as zero-padded `YYYY/MM/DD HH:mm JST` (no seconds or weekday).
  Never label it official publication time.
- Trim runtime timestamp input and accept parser-compatible finite dates,
  including the collector's UTC ISO 8601 and offset-based values. Render
  `更新日時不明` for empty/whitespace-only, malformed, non-date, and
  out-of-range values.
- Link only to the matching public collector GitHub JSON file. Do not invent
  organizer result URLs or add a new upstream field.
- Always show a text disclaimer that the viewer displays collected data, not an
  official result. Invalid time is explicit unknown text; empty race IDs have
  no link.
- Trim nonblank race IDs before encoding them as one path segment. Use a
  same-tab link labeled `取得元データ (GitHub)` with visible keyboard focus.
- Keep the existing RaceHeader title/category/count row and add only a
  full-width wrapping metadata row inside the sticky header. Render it only
  for an already successful race; loading/error/not-found/analysis-unavailable
  branches and all table/chart/route/fetch/data-contract behavior remain
  unchanged.

## Phase 2 Slice 7 task graph

### P2S7-1 - Pure URL contract and tests

- Status: DONE
- Objective: Add total parsing, normalization, serialization, and query-update
  helpers for Home filters and race analysis state.
- Scope: new `lib/urlState.ts`, new `tests/urlState.test.ts`.
- Dependencies: specification audit clear.
- Do-not-change: React components, upstream types, route structure, data
  fetching, and comparison semantics.
- Acceptance: defaults, allowlists, repeated fixed IDs, dedupe/caps,
  positive-integer laps, invalid fallback, context parameters, and unknown
  query preservation are behavior-tested.
- Verification: focused tests and full validation.

### P2S7-2 - Home URL synchronization

- Status: DONE
- Objective: Restore and write season/series filters from the URL and carry
  valid list context into meet links.
- Scope: `components/MeetSelector.tsx`, `app/page.tsx` only if required by
  the client search-param boundary.
- Dependencies: P2S7-1.
- Do-not-change: meet data fetching, filtering semantics, list ordering, or
  loading/error UI.
- Acceptance: filter changes push canonical URLs, season changes clear series,
  reload/revisit/back-forward restore state, and invalid values are safe.
- Verification: typecheck, lint, build, and browser smoke.

### P2S7-3 - Race URL synchronization and controlled chart state

- Status: DONE
- Objective: Restore and write category, rider, comparison, fixed IDs, active
  tab, and deliberate pinned lap state while preserving existing UI behavior.
- Scope: `components/RaceViewer.tsx`, `components/ChartTabs.tsx`.
- Dependencies: P2S7-1; P2S7-2 is independent and may be complete first.
- Do-not-change: chart formulas, data transforms, route/error behavior,
  comparison hook contracts, or upstream JSON contracts.
- Acceptance: state is shareable and reloadable, category changes clear the
  specified state, back/forward restores meaningful states, hover is not
  serialized, and all existing limits/reconciliation remain authoritative.
- Verification: typecheck, lint, build, and browser smoke.

### P2S7-4 - Canonical documentation and closeout

- Status: DONE
- Objective: Record the shipped URL contract, compatibility behavior, and
  verification evidence in canonical docs and a dated history document.
- Scope: `docs/PRODUCT.md`, `docs/DESIGN.md`, `docs/IMPLEMENTATION_PLAN.md`,
  `docs/SPEC_AUDIT.md`, and one new dated history document.
- Dependencies: P2S7-1 through P2S7-3 and verification.
- Do-not-change: historical documents, deployment settings, or unrelated
  worktree files.
- Acceptance: canonical docs match the implementation and
  `docs/SPEC_AUDIT.md` ends with exactly `STATUS: CLEAR`.
- Verification: documentation review and `git diff --check`.

### P2S7-5 - Full verification and independent review

- Status: DONE
- Objective: Run all required checks, browser smoke, bounded revisions, and
  independent review, then commit and push the completed slice.
- Scope: tests, typecheck, lint, build, diff hygiene, browser smoke, reviewer,
  commit, and push.
- Dependencies: P2S7-4.
- Do-not-change: credentials, deployment configuration, historical docs, and
  unrelated user changes.
- Acceptance: all required checks pass, reviewer returns `PASS`, and the
  completed Slice 7 commit is pushed to the configured upstream.

## Phase 2 Slice 7 verification evidence

- Automated checks passed on 2026-09-05: `npm.cmd test` (48/48),
  `npx.cmd tsc --noEmit`, `npm.cmd run lint`, `npm.cmd run build`, and
  `git diff --check`.
- Local browser smoke passed for Home filter URL restoration and context links,
  shareable rider/tab/lap state, category reset, invalid/stale values with
  repeated unknown parameters, normal race data, a 6-rider DNF category, a
  68-rider category, a DNF rider, a lapped finished rider, and not-found.
- Narrow-screen behavior remains covered by the existing Slice 4 responsive
  smoke and unchanged layout boundaries; this slice adds only URL state and
  controlled chart wiring.

## Slice 7 execution order

```text
two spec auditors -> specification resolution -> P2S7-1 and P2S7-2
  -> P2S7-3 -> P2S7-4 -> P2S7-5
```

## Slice 7 resolved design decisions

- Use readable `URLSearchParams` state. Home uses `season` and `series`; race
  uses `category`, `rider`, `compare`, repeated `fixed`, `tab`, and `lap`.
  Race links may carry matching Home season/series as return context.
- Parse synchronously with `useSearchParams`. Resolve category against the
  server-loaded meet before the first race fetch. Do not rewrite Home or
  race-dependent values while their data is loading or in error; normalize
  them after successful data is available.
- Use a two-phase pure helper API: raw parsing is total and data-independent;
  normalization validates against the available meet/race snapshot and
  produces the canonical state. No fetch or React state belongs in the helper.
- Default values are omitted. Known query keys serialize as season, series,
  category, rider, compare, fixed (repeated), tab, lap; unknown repeated pairs
  are preserved in relative order after known keys.
- Every deliberate filter, selection, mode, fixed, tab, and lap action uses
  one `push`; canonical cleanup uses `replace`. Hover never writes the URL.
- Category changes clear rider/fixed/tab/lap and restore comparison `2`.
  Primary changes remove the selected ID from fixed IDs in that same entry.
  Tab changes preserve a valid pinned lap. Pinned mode with no fixed IDs stays
  pinned and keeps the existing no-comparison state.
- Primary IDs may refer to any existing rider, preserving unavailable states;
  fixed IDs must be graphable, non-primary, unique, and capped at four. `all`
  over the existing graphable limit falls back to omitted default `2`.
- A valid lap is normalized against the race axis even without a valid primary.
  An invalid lap is removed and falls back to an unpinned first lap; an empty
  axis removes it and leaves active/pinned state null. Back links carry only
  the first present season/series context values matching the current meet;
  a global series context may omit season, while stale context links to `/`.

## Phase 2 Slice 5 task graph

### P2S5-1 — Pure chart-detail transform and tests

- Status: DONE
- Objective: Return exact per-rider detail for one lap using the existing
  checkpoint/timed-lap validity rules and gap/pace signs.
- Scope: `lib/dataTransform.ts`, `tests/dataTransform.test.ts`.
- Dependencies: specification audit clear.
- Do-not-change: upstream types, route/error behavior, comparison selection,
  existing series builders, and unrelated worktree files.
- Acceptance: rank/checkpoint, lap/timed-lap, cumulative-gap, and pace values
  are sparse; missing/duplicate/invalid values are null; primary difference
  baseline is only emitted when its metric is valid; ranks are same-lap.
- Verification: focused tests and full validation.

### P2S5-2 — Shared detail panel and lap navigation

- Status: DONE
- Objective: Add a stable below-chart panel with native selector,
  previous/next controls, clear pin action, readable values, role labels, and
  mobile-safe wrapping.
- Scope: new `components/ChartDetailPanel.tsx`.
- Dependencies: P2S5-1.
- Do-not-change: chart data builders, route states, or upstream contracts.
- Acceptance: the same panel supports keyboard selection and displays explicit
  `未計測` without relying on color; controls are focus-visible and 44px.
- Verification: typecheck, lint, browser smoke at 320px/390px.

### P2S5-3 — Chart interaction integration

- Status: DONE
- Objective: Connect shared active/pinned lap state to all four charts. Hover
  updates, click/tap pins, and an active-lap marker reinforces the selected
  point while existing tooltips remain intact.
- Scope: `components/ChartTabs.tsx`, `components/RankBumpChart.tsx`,
  `components/GapChart.tsx`, `components/PaceChart.tsx`,
  `components/LapTimeChart.tsx`.
- Dependencies: P2S5-1 and P2S5-2.
- Do-not-change: line types, sparse data, role styles, comparison modes, or
  chart formulas.
- Acceptance: switching tabs preserves valid lap selection, chart hover/tap
  reaches the same panel detail, and no chart interaction removes the
  keyboard path.
- Verification: full validation and browser smoke.

### P2S5-4 — Product documentation and closeout

- Status: DONE
- Objective: Record the persistent chart-detail contract and close the slice.
- Scope: `docs/PRODUCT.md`, `docs/DESIGN.md`,
  `docs/IMPLEMENTATION_PLAN.md`, `docs/SPEC_AUDIT.md`.
- Dependencies: P2S5-1 through P2S5-3 and reviewer PASS.
- Do-not-change: historical docs, deployment settings, or unrelated changes.
- Acceptance: canonical docs describe shipped behavior and
  `docs/SPEC_AUDIT.md` ends exactly with `STATUS: CLEAR`.
- Verification: documentation review and `git diff --check`.

### P2S5-5 — Verification, browser smoke, and independent review

- Status: DONE
- Objective: Run required checks, verify responsive interaction, obtain
  independent PASS, then commit and push only intended changes.
- Scope: tests, typecheck, lint, build, diff hygiene, browser smoke, review,
  bounded revisions, Git handoff.
- Dependencies: P2S5-1 through P2S5-4.
- Do-not-change: credentials, deployment configuration, historical assets, or
  unrelated user changes.
- Acceptance: every required check passes and reviewer returns `PASS`.

Execution order:

```text
two spec auditors -> specification resolution -> P2S5-1
  -> P2S5-2 -> P2S5-3 -> P2S5-4 -> P2S5-5
```

### Resolved design decisions

- The panel is shared by all chart tabs and is always placed immediately
  below the active chart; it is not a second chart or a mobile-only duplicate.
- Hover changes the unpinned active lap. Chart click/tap and panel keyboard
  actions pin the lap. The clear action unpins without changing the data
  semantics.
- Native select plus previous/next buttons is the keyboard/touch mechanism;
  raw SVG dots are not made independently focusable.
- The panel renders comparison riders in the same reconciled order and uses
  the current role labels. All mode may use a vertically scrollable value list.
- `raceLapNumbers[0]` is the only first-lap fallback. An empty axis has no
  selected lap. Chart-level events use only the Recharts active axis
  index/payload; empty-area events are ignored, but a valid axis lap may be
  pinned even when every rider value is missing.
- Gap/pace always render a display-only primary row first. It is `±0` only
  when the primary metric is valid; otherwise it is `未計測` and is never
  added to the chart payload. With no comparison riders the value area says
  `比較対象なし` while the lap controls remain available.
- `ChartDetailPanel` uses `min-h-[13rem]` and a fixed bounded value-list area
  so its outer height remains stable for the same tab/mode. Existing status
  cards remain authoritative for DNF/lapped wording; the panel uses
  `未計測` for unavailable values.
- No URL synchronization is included in this slice.

## Baseline

Phase 2 Slice 1 fixed comparison, Slice 2 role-based chart styling, and Slice
3 time-difference analysis are complete on remote `main`. Slice 4 adds the
measured lap table and compact lap statistics described in `docs/DESIGN.md`.

## Task graph

### P2S3-1 — Difference semantics and regression tests

- Status: DONE
- Objective: Give cumulative and per-lap difference builders explicit,
  tested semantics and same-lap sparse behavior.
- Scope: `lib/dataTransform.ts`, `tests/dataTransform.test.ts`.
- Dependencies: specification audit clear.
- Do-not-change: upstream types/contracts, comparison selection, route/error
  behavior, and unrelated dirty-worktree files.
- Acceptance: sign meaning, same-lap joins over the retained union lap axis,
  valid-timed-lap gate, missing primary/target values, DNF/lapped edges, and
  compatibility are covered.
- Verification: focused tests and full validation.

### P2S3-2 — Same-lap rank detail in shared tooltip

- Status: DONE
- Objective: Extend the existing role-aware tooltip with measured rank detail
  for primary/fixed riders at the hovered lap.
- Scope: `components/RoleAwareTooltip.tsx`, `components/GapChart.tsx`,
  `components/PaceChart.tsx`.
- Dependencies: valid lap-map contract from P2S3-1.
- Do-not-change: context aggregation rules, sparse payload filtering, line
  interpolation, or chart selection state.
- Acceptance: checkpoint ranks are used for cumulative gap, timed-lap ranks
  for per-lap difference, ranks appear only with emitted metric values,
  context remains a current-point metric summary, and the tooltip wraps safely
  on mobile.
- Verification: typecheck, lint, focused tests, and browser smoke.

### P2S3-3 — Difference chart vocabulary and visible sign guidance

- Status: DONE
- Objective: Make the existing difference tabs and supporting copy explain
  cumulative versus per-lap meaning and positive/negative direction.
- Scope: `components/ChartTabs.tsx`, `components/GapChart.tsx`,
  `components/PaceChart.tsx`.
- Dependencies: tooltip API complete.
- Do-not-change: rank/lap chart meaning, role styles, `linear` lines,
  `connectNulls={false}`, or comparison behavior.
- Acceptance: user-facing labels are distinct, selected rider is explicitly
  the zero reference, and sign explanations are visible without relying on
  color.
- Verification: full validation and browser smoke at desktop/mobile widths.

### P2S3-4 — Product documentation and closeout

- Status: DONE
- Objective: Record the implemented difference semantics and Slice 4 boundary
  in canonical product documentation.
- Scope: `docs/PRODUCT.md` and this plan.
- Dependencies: implementation behavior verified.
- Do-not-change: historical docs, release history, deployment settings, or
  unrelated Autobuild files.
- Acceptance: docs describe formulas, signs, sparse behavior, and deferred
  lap-table scope accurately.
- Verification: documentation review and `git diff --check`.

### P2S3-5 — Verification and independent review

- Status: DONE
- Objective: Run required checks, browser smoke, independent review, and
  commit/push only the approved Slice 3 files.
- Scope: tests, typecheck, lint, build, diff hygiene, browser smoke, reviewer,
  bounded revisions, and Git handoff.
- Dependencies: all implementation tasks complete.
- Do-not-change: unrelated worktree changes, credentials, deployment
  configuration, and historical documents.
- Acceptance: every required check passes and reviewer returns `PASS`.

## Execution order

```text
two spec auditors -> specification resolution -> P2S3-1
  -> P2S3-2 -> P2S3-3 -> P2S3-4 -> P2S3-5
```

No parallel worker may edit the same source file as another worker.

## Resolved design decisions

- Slice 3 uses the existing `gap` and `pace` chart paths; it does not add a
  new chart or a lap table.
- User-facing `gap` becomes `タイム差` for cumulative difference, and
  user-facing `pace` becomes `周回差` for per-lap difference.
- Positive cumulative difference means the comparison rider is behind at that
  lap; positive per-lap difference means the comparison rider was slower on
  that lap. The selected rider is always the zero reference.
- The union lap axis is retained, but missing values are omitted per rider.
  Same-lap `rankAtLap` is shown only when the corresponding finite metric
  record exists: checkpoint records for cumulative gap and timed-lap records
  for per-lap difference. Context ranks are not aggregated or inferred.
- Existing `buildGapSeries`, `buildPaceDeltaSeries`, and `GapSeriesPoint`
  exports retain their signatures and sparse shape; semantic clarification
  does not change an external contract.
- DNF/lapped status remains represented by existing result/summary behavior;
  Slice 3 adds no chart status label. Slice 4 owns lap-table/statistics UI and
  reusable lap-statistics transforms, but may consume this tooltip contract.
- Existing role styling, context summaries, sparse values, line types, and
  comparison modes remain unchanged.
- Slice 4 will separately address lap tables and fastest/average/max-loss
  summaries after this semantic layer is stable.

## Phase 2 Slice 4 task graph

### P2S4-1 — Lap transform contract and regression tests

- Status: DONE
- Objective: Add pure, reusable transforms for measured lap rows, fastest
  lap, arithmetic average, and maximum primary loss to a fixed rider.
- Scope: `lib/dataTransform.ts`, `tests/dataTransform.test.ts`.
- Dependencies: specification audit clear; Slice 3 transform semantics.
- Do-not-change: upstream types, existing result classification, chart series
  signatures, comparison state, and missing-data rules.
- Acceptance: valid-timed-lap filtering, earliest tie rules, sparse matching
  comparison deltas, positive loss selection, DNF/lapped, duplicates, and
  missing values are covered by behavior-focused tests.
- Verification: focused tests, full validation.

### P2S4-2 — Compact lap statistics surface

- Status: DONE
- Objective: Render fastest-lap, average-lap, and pinned maximum-loss
  summaries using the transform contract.
- Scope: new `components/LapSummaryCard.tsx`, `components/RaceViewer.tsx`.
- Dependencies: P2S4-1.
- Do-not-change: existing `SummaryCard` status meanings, comparison controls,
  chart selection, or route/error states.
- Acceptance: selected rider statistics appear only with valid measured laps;
  fixed-mode loss identifies rider/lap; numeric/all modes omit the loss item;
  empty and unavailable states remain understandable.
- Verification: typecheck, lint, browser smoke at desktop/mobile widths.

### P2S4-3 — Responsive measured lap table

- Status: DONE
- Objective: Add an accessible numeric table that exposes selected-lap
  metrics and optional fixed-rider per-lap differences.
- Scope: new `components/LapDetailTable.tsx`, `components/RaceViewer.tsx`.
- Dependencies: P2S4-1; P2S4-2 may share the same integration edit.
- Do-not-change: existing chart data, tooltip behavior, or result table
  layout outside the analysis region.
- Acceptance: desktop columns and mobile labeled rows show identical measured
  values; pinned columns are sparse; long labels wrap; no page overflow; no
  color-only meaning.
- Verification: typecheck, lint, production build, browser smoke at 320px,
  390px, and desktop widths.

### P2S4-4 — Canonical documentation and closeout

- Status: DONE
- Objective: Record the Slice 4 behavior and closeout evidence in the
  canonical product documents without rewriting historical records.
- Scope: `docs/DESIGN.md`, `docs/PRODUCT.md`,
  `docs/IMPLEMENTATION_PLAN.md`, `docs/SPEC_AUDIT.md`.
- Dependencies: P2S4-1 through P2S4-3 verified.
- Do-not-change: historical docs, release/deployment settings, and unrelated
  worktree files.
- Acceptance: formulas, sparse behavior, responsive presentation, and
  validation evidence match the implementation; `SPEC_AUDIT.md` ends with
  exactly `STATUS: CLEAR`.
- Verification: documentation review and `git diff --check`.

### P2S4-5 — Verification and independent review

- Status: DONE
- Objective: Run required checks, browser smoke, independent review, and the
  normal commit/push handoff for Slice 4.
- Scope: tests, typecheck, lint, build, diff hygiene, browser smoke, bounded
  revisions, reviewer, commit, and push.
- Dependencies: P2S4-4.
- Do-not-change: credentials, deployment configuration, historical documents,
  and unrelated user changes.
- Acceptance: all required checks pass, reviewer returns `PASS`, and the
  completed Slice 4 commit is pushed to the configured upstream.

## Slice 4 execution order

```text
two spec auditors -> specification resolution -> P2S4-1
  -> P2S4-2 -> P2S4-3 -> P2S4-4 -> P2S4-5
```

## Slice 4 resolved design decisions

- The lap table is selected-rider-first and uses `getValidTimedLaps`; it does
  not synthesize missing laps or convert checkpoint-only records to timed
  rows.
- Fastest is the minimum measured lap with earliest-lap tie breaking. Average
  is the arithmetic mean of all measured timed laps.
- Only pinned fixed riders receive comparison columns. Their displayed delta
  keeps the existing `fixed - primary` sign convention; maximum loss uses
  `primary - fixed` and requires a positive result.
- A DNF or lapped rider can show the valid measured rows before the boundary,
  while the existing result summary remains the status authority.
- Mobile uses stacked labeled rows rather than requiring horizontal scrolling.
- The DNF boundary is the greatest lap number in the rider's valid checkpoint
  set; malformed records outside that set are ignored rather than treated as
  a new status event.
- Lap/cumulative/average values use `formatSecToClock`, and signed deltas and
  losses use `formatGapSec`; all calculations and tie-breaking use raw finite
  seconds before display rounding.
- When checkpoints exist but no valid timed laps exist, charts and the
  existing status card remain available and the new table shows an explicit
  empty state with no fastest/average values.
- Every reconciled fixed rider receives a sparse table column in rendered
  comparison order, including an all-blank column when no matching lap exists;
  stale IDs are excluded by the existing comparison reconciliation. Maximum
  loss ties prefer the earliest `lapNumber`; if tied on the same lap, they
  prefer the fixed-rider order supplied to the table.
- The table uses one `role="table"` DOM representation that switches to a
  labeled grid layout on narrow screens. The summary is placed after
  `SummaryCard` on the left; the table is above charts on the right.

## UX redesign audit v2 — implementation plan

This plan is the bounded follow-up to the documentation-only audit in
`docs/history/ux-redesign-spec-v2.md`. UX2-1 and UX2-2 are complete and UX2-3 is the
active implementation slice. UX2-4 and UX2-5 remain gated by their stated
dependencies.

### UX2-1 — Workspace state and scroll intent

- Status: DONE (2026-09-05; reviewer PASS)
- Objective: Derive `browse`/`analyze` from the existing rider URL state and
  separate same-analysis scroll-preserving actions from category/new-route
  navigation.
- Scope: `components/RaceViewer.tsx`, workspace wrapper, focus/scroll intent;
  preserve `lib/urlState.ts` contract.
- Dependencies: UX redesign spec v2; no new dependency.
- Do not change: upstream types, data semantics, chart formulas, error/not-found
  boundaries, or public routes.
- Acceptance: rider/comparison/tab/lap actions do not force page top; category
  change clears dependents and may start at top; direct/deep-link and
  back/forward behavior follows the state table.
- Verification: focused tests, typecheck, browser scroll/focus smoke.

### UX2-2 — Chart-first workspace composition

- Status: DONE (2026-09-06; reviewer PASS)
- Objective: Make the active workspace render context/status, `ChartTabs`, then
  `LapDetailTable`, with full results collapsed to an explicit on-demand surface.
- Scope: `RaceViewer.tsx`, new `AnalysisContextBar.tsx`,
  `RiderSelector.tsx`, Desktop-only result summary disclosure, Desktop ordering
  and workspace containers; preserve `ChartTabs.tsx` and `LapDetailTable.tsx`
  value/data behavior.
- Dependencies: UX2-1.
- Do not change: chart data, chart tabs, sparse values, DNF/lapped meaning, or
  detail-table value contracts.
- Acceptance: valid active rider shows context, chart tabs, and a meaningful
  plot frame in the initial 1440×900 and 1280×720 Desktop viewport; full
  results remain keyboard-reachable through an explicit disclosure; UX2-1 and
  pre-UX2-3 mobile behavior remain intact.
- Verification: existing tests, build, browser smoke at 1440×900/1280×720.

#### UX2-2 resolved implementation tasks

1. Add a presentation-only `AnalysisContextBar` with text labels for all
   active context values; keep `RaceViewer` as the state owner.
2. Add a Desktop-only native results disclosure after the active workspace;
   preserve the full browse/mobile result surface and its existing bounded
   list scroll.
3. Render the Desktop active workspace with a 280–320px visual-left control
   rail and a primary chart column; keep `ChartTabs` before `LapDetailTable` in
   the primary reading order.
4. Close the full rider list when browse selection enters analysis while
   retaining search, keyboard targets, and UX2-1 trigger focus behavior.
5. Verify at `lg` boundary and 1440×900/1280×720/390×844/320×568 without
   modifying URL keys, history semantics, chart/data transforms, or mobile
   sheet/header behavior.

### UX2-3 — Responsive compact controls

- Status: DONE (2026-09-06; independent reviewer PASS)
- Objective: Make active Mobile analysis chart-first while keeping current
  context visible and moving low-frequency rider selection into an accessible
  native bottom sheet and comparison choices into a native disclosure.
- Scope: `RaceViewer.tsx`, `RiderSelector.tsx`, `ChartTabs.tsx`, a Mobile
  comparison disclosure/presentation helper, responsive workspace styles,
  focused tests, and UX2-3 report documentation.
- Dependencies: UX2-2; coordinate with UX2-2 without parallel edits to the
  same integration file.
- Do not change: URL keys/history semantics, chart/data/result calculations,
  graphable/all limit, four fixed-rider limit, Desktop UX2-2 branch, or page
  scroll ownership.
- Acceptance: browse remains results-first; active Mobile is context → compact
  controls → chart → existing supporting content → one closed results
  disclosure; rider sheet and comparison disclosure preserve focus/scroll,
  keyboard, long-name, safe-area, and virtual-keyboard behavior at 390px/320px.
- Verification: full tests, new presentation/sheet tests, typecheck, lint,
  production build, diff check, keyboard/touch browser smoke, screenshots at
  both mobile sizes, and Desktop regression smoke.

#### UX2-3 resolved implementation tasks

1. Extend the presentation classifier so browse remains full-result-first,
   active Mobile mounts one closed results disclosure after the workspace, and
   active Desktop remains the UX2-2 disclosure branch.
2. Add the compact Mobile context/action row and native modal rider sheet;
   reuse existing rider search/filter/selection semantics and return focus to
   the trigger without URL or scroll workarounds.
3. Add the native Mobile comparison disclosure while preserving existing
   comparison callbacks, pinned IDs, all-mode guard, labels, and 44px targets.
4. Render active Mobile chart-first with explicit DOM order; keep existing
   SummaryCard, LapSummaryCard, LapDetailTable, error, and unavailable meaning.
5. Verify the 1024px boundary, 390px/320px overflow and keyboard states,
   repeated analysis, UX2-1, and UX2-2 Desktop regressions.

### UX2-4 — Results / Lap Detail / supporting information hierarchy

- Status: DONE (2026-09-06; independent reviewer PASS)
- Objective: Apply progressive disclosure to supporting Results and Lap Detail
  while keeping chart/context primary and preserving all existing information.
- Scope: `components/RaceViewer.tsx`, new presentation-only Lap Detail
  disclosure, pure supporting-label helper/tests, UX2-4 report, and browser
  verification. No data-transform or URL-writer changes.
- Dependencies: UX2-2, UX2-3.
- Do not change: chart calculations, `LapDetailTable` values/semantics,
  `RaceResultsTable` data/status semantics, URL keys/history, existing error
  kinds, upstream/collector contract, mobile rider/comparison architecture,
  or production dependencies.
- Acceptance: active Results and Lap Detail are discoverable closed disclosures;
  existing tables remain fully usable when open; no chart competition, page-top
  reset, table/status/accessibility regression, or page horizontal overflow.
- Verification: full tests plus focused UX2-4 tests, typecheck, lint, build,
  diff check, CUA browser smoke at Desktop/Mobile targets, and independent
  reviewer PASS.

#### UX2-4 implementation task graph

1. **UX2-4-A — Presentation primitive and labels** — DONE. Own
   `components/LapDetailDisclosure.tsx`, `lib/supportingPresentation.ts`, and
   focused tests. Depend on the resolved disclosure contract. Do not edit
   `RaceViewer.tsx` or data transforms.
2. **UX2-4-B — RaceViewer integration** — DONE. Own only
   `components/RaceViewer.tsx`; wire controlled local disclosure state,
   count-bearing Results summaries, and explicit Results rider return behavior.
   Do not change URL helpers or chart/table internals.
3. **UX2-4-C — Documentation and verification** — DONE. Own
   `docs/history/ux2-4-information-hierarchy-report.md` and verification evidence;
   run required checks and browser matrix. Do not change product code.

### UX2-5 — Full verification, user test, review, and closeout

- Status: COMPLETE (2026-09-06 recovery closeout)
- Objective: Run the integrated fresh-user, production, responsive,
  accessibility, URL/history, recovery, and regression gate for UX2-1–UX2-4.
- Scope: tests/typecheck/lint/build, `git diff --check`, public production
  smoke, task metrics, bounded P0/P1 fixes only, independent usability and
  technical review, final report, and UX3 backlog handoff.
- Dependencies: UX2-4.
- Acceptance: all required checks pass, reviewer returns PASS, and Task 1–5
  show improved Time to Insight without regression of existing semantics.
- Verification: project required commands plus the v2 user-test protocol.

Final acceptance override: AC1–AC21 from the UX2-5 task brief are individually
reported. `RELEASE READY` requires all 21 PASS, zero P0/P1 findings, required
automated checks PASS, both independent reviewers PASS, and final production
verification PASS.

#### UX2-5 bounded task graph

1. **UX2-5-A — Specification audit and resolution** — DONE. Two independent
   auditors reviewed the source-of-truth documents and current implementation;
   decisions are recorded in `docs/SPEC_AUDIT.md`, which ends in
   `STATUS: CLEAR`. Recovery resolutions preserve the historical
   `revision_cycles=4/3` state, reuse the unchanged usability PASS, require a
   fresh technical PASS, and define the post-push evidence required for AC21.
2. **UX2-5-B — Integrated production and fresh-user verification** — DONE.
   Operate the public alias and collect task, accessibility, responsive,
   recovery, URL/history, and regression evidence. Product-code changes are
   allowed only for observed P0/P1 or small low-risk blocking defects.
3. **UX2-5-C — Final evidence and backlog** — IN PROGRESS. Write
   `docs/history/ux2-5-final-validation-report.md` and, for non-blocking future work,
   `docs/history/ux3-backlog.md`; preserve historical reports. The human-authorized
   recovery is a single bounded continuation and does not reset revision
   history.
4. **UX2-5-D — Required validation and independent review** — READY. Run the
   project checks and obtain the recorded usability-first PASS plus a fresh
   technical reviewer PASS before commit/push. The post-push public smoke is
   then required for AC21.

Recovery closeout supersedes the intermediate graph labels above: UX2-5-C
and UX2-5-D are DONE after the final report, validation, technical review,
commit/push, and public production smoke. The historical intermediate labels
are retained as an audit trail rather than rewritten.

#### UX2-5 no-change boundary

No UX2-5 implementation may add a feature, route, URL key, dependency, data
field, chart formula, or UX3-scale layout. The existing Vercel production
deployment is verified separately from local checks; unavailable browser
instrumentation is recorded as a limitation, not silently substituted with
an assertion.

### Future execution order

```text
UX2-1 -> UX2-2 -> UX2-3 -> UX2-4 -> UX2-5
```

## UX3-7 — Consolidated pre-release remediation

Status: IN PROGRESS. This plan supersedes the historical UX3-6 recommendation
to wait for External Human evidence. Participants remain zero and the fact is
recorded, but it is not a release blocker.

### Task graph

1. **UX3-7-S — specification audit and resolution** — DONE. Read the
   P-A-01 source, Astra/Sol/Terra source records, UX3-4/5/6 reports, and the
   current UI. Two independent `spec_auditor` agents must identify only
   implementation-significant ambiguity. Resolve all legitimate questions in
   `docs/DESIGN.md`, this plan, and `docs/SPEC_AUDIT.md`.
2. **UX3-7-A — analysis entry and control affordance** — DONE. Own
   `components/RaceViewer.tsx`, `components/AnalysisContextBar.tsx`,
   `components/RiderSelector.tsx`, `components/ComparisonAdjuster.tsx`,
   `components/ComparisonRiderPicker.tsx`, and their focused tests. Add the
   first graphable rider URL-replace default only when the raw URL lacks a
   `rider` key; sort by displayed final position and require valid graph data.
   Preserve explicit stale/non-graphable rider behavior, unknown query keys,
   history, focus, comparison limits, and metric semantics. Add named controls
   and compact comparison names without duplicating controls.
3. **UX3-7-B — chart identity and visibility** — DONE. Own
   `components/ChartTabs.tsx`, `RankBumpChart.tsx`, `GapChart.tsx`,
   `PaceChart.tsx`, `LapTimeChart.tsx`, `ChartDetailPanel.tsx`, and chart
   tests. Replace duplicate built-in legends with the shared accessible key,
   clarify selected-lap action/result copy, remove duplicate built-in legends,
   and set chart frames to `h-72 sm:h-[22rem] lg:h-[30rem]`. Do not alter
   chart data, metrics, tooltip semantics, or transforms.
   The shared series-style contract must also provide four distinct fixed and
   ten distinct numeric-context dash/marker assignments, and all four chart
   components must render the assigned marker shape in their dots. The primary
   rider keeps its dedicated solid circle style and does not consume fixed or
   context assignment capacity; fixed styles follow active-ID order and context
   styles follow displayed rider order after role classification.
4. **UX3-7-C — integration tests and report** — DONE. Own new or
   updated focused tests and `docs/user-testing/ux3-7-consolidated-pre-release-remediation.md`.
   Include the full decision matrix, source traceability, validation evidence,
   remaining severity counts, production smoke, and post-release human plan.
5. **UX3-7-V — required validation and browser verification** — IN PROGRESS.
   Run tests, typecheck, lint, build, diff check, local browser flow,
   responsive approximations/exact viewports where available, and
   accessibility checks. Start the independent `reviewer` only after all pass.
6. **UX3-7-R — bounded revision** — BLOCKED by reviewer. Convert each valid
   reviewer finding into a bounded implementer task, revalidate, and review
   again, with at most three cycles.
7. **UX3-7-P — commit, push, and production smoke** — BLOCKED by PASS. Stage
   only intended UX3-7 changes, commit normal history, push the configured
   upstream, verify the production deployment and smoke test, then mark the
   loop `DONE`.

### Boundaries and commands

No task may edit data contracts, collector behavior, production credentials,
deployment configuration, unrelated user changes, or historical UX3 source
files. The required commands are `npm test`, `npx tsc --noEmit`,
`npm run lint`, `npm run build`, and `git diff --check`; browser verification
uses the local dev server and the production alias when reachable.

## UX3-7R Owner Review Remediation REDO

The previous UX3-7 verdict remains historical. This plan treats the original
P-A-01 record as the primary acceptance source and requires visible screen
change, not implementation counts.

### Task graph

1. **UX3-7R-A — source and false-positive audit — READY**
   - Read the complete P-A-01 record and extract every negative or improvement
     answer with its exact question ID and answer.
   - Audit `28683845d05a43db5b61366dff5cfcc3a6959b31..30ee798a2dbc82f828fc0f28837c9663ee9bbd39`.
   - Reconcile Astra, Sol, Terra, UX3-4, UX3-5, UX3-6, and the old UX3-7
     report without overwriting historical docs.
   - Output: detailed finding inventory and design decisions in the UX3-7R
     report and current design/audit docs.

2. **UX3-7R-B — macro analysis layout — READY after A**
   - Restructure active analysis so the compact control/identity deck precedes
     a full-width primary chart, with summary/detail/results below.
   - Keep all state transitions, URL serialization, disclosures, and semantic
     data unchanged.

3. **UX3-7R-C — interaction and visual hierarchy polish — READY after A**
   - Make `MAIN RIDER`, change action, comparison identity, metric, series key,
     and Results action visually scannable in the new structure.
   - Preserve keyboard semantics and minimum target sizing.

4. **UX3-7R-D — behavior tests and exact viewport evidence — READY after B/C**
   - Add/update tests for observable structure and preserve regression tests.
   - Capture same-state Production-before and local/Production-after screenshots
     at all four exact viewport sizes using a temporary Playwright script or
     existing E2E tooling; visually inspect every pair.

5. **UX3-7R-E — fresh independent review — BLOCKED until D passes**
   - Run one fresh independent reviewer pass against the current screens and
     implementation, not prior verdicts. Multiple reviewer personas are not a
     UX3-7R3 release requirement.
   - Review P-A-01 acceptance matrix, regression protection, accessibility,
     and release risk.

6. **UX3-7R-F — validation, report, commit/push, Production — BLOCKED until E**
   - Run all required commands, write the new report, commit only intended
     UX3-7R changes, push normally, verify deployment and repeat smoke/visual
     checks against the production URL.

### Boundaries

Do not change the old UX3-7 report, unrelated user files, external data
contracts, deployment configuration, dependencies, or the product's URL and
metric semantics. A P-A-01 issue may not be deferred for lack of External
Human evidence. It may only remain unresolved with a concrete technical or
product-direction reason documented in the new report.

### Resolved implementation decisions

- Remove the active-analysis desktop two-column rail from the primary layout.
  Use a compact, full-width control/identity deck followed by the chart stage,
  then supporting detail and Results disclosure/table.
- Keep current rider and comparison summaries visible at all breakpoints;
  detailed pickers may remain in existing dialog/disclosure surfaces.
- Keep Results closed by default in analysis, but expose its action in the
  initial race/analysis context. The existing table remains the only result
  selection authority and no disclosure state is serialized in the URL.
- Use the explicit Before state: released Production alias, `MMJ-256-005`,
  `rider=KNS-000-4368`, rank tab, default `±2`, and no lap pin. Capture the
  same state at all required exact viewport sizes.
- Treat any P-A-01 complaint that remains materially visible as a failure;
  functional PASS, code change, or fresh synthetic PASS cannot override it.

## UX3-7R2 Final Owner Acceptance Closure

This is the active bounded implementation plan. Existing UX3-7R changes and
the old UX3-7R report/evidence are preserved as user-owned history. The plan
uses the source and decisions in the active UX3-7R2 section of `docs/DESIGN.md`.

### Task graph

1. **UX3-7R2-S — specification audit and resolution — IN_PROGRESS**
   - Spawn two independent `spec_auditor` agents.
   - Audit PRODUCT, DESIGN, this plan, SPEC_AUDIT, P-A-01, the UX3-7R report,
     and the current navigation/data/feedback/chart sources.
   - Resolve every implementation-significant question in the documents and
     finish SPEC_AUDIT with exactly `STATUS: CLEAR`.

2. **UX3-7R2-N — single sticky context navigation — BLOCKED until S**
   - Scope: `RaceHeader`, `RaceViewer`, navigation tests/docs.
   - Move the existing list link and category selector into the existing
     sticky header; preserve URL/history and mobile height constraints.
   - Do not alter chart/control-deck layout or add another sticky layer.

3. **UX3-7R2-D — rider-first discovery — BLOCKED until S**
   - Scope: `app/page.tsx`, new discovery component/route/helper/tests, and
     data-source-compatible docs.
   - Add opt-in cross-meet/category name/ID search backed by the existing raw
     race JSONs, bounded concurrency, warm-runtime TTL cache, explicit loading,
     empty, incomplete, and retryable error states, and direct deep links.
   - Do not change collector contracts, add a database, or fetch on initial
     page load.

4. **UX3-7R2-F — feedback placement and step explanation — BLOCKED until S**
   - Scope: feedback entry/layout, chart reading guide, focused tests/docs.
   - Make feedback discoverable on both Desktop and Mobile without a sticky
     obstruction; explain rank step semantics concisely without changing data.

5. **UX3-7R2-V — integration, exact viewport evidence, and functional flow —
   BLOCKED until N/D/F
   - Run test, typecheck, lint, build, diff check, and browser verification at
     1440×900, 1280×720, 390×844, and 320×568.
   - Save only new final evidence under `docs/user-testing/evidence/ux3-7r2/`.
   - Recheck the 30 protected CLEARLY CHANGED units, MR-01–03, POS-01–05, and
     all requested navigation, analysis, discovery, feedback, and URL flows.

6. **UX3-7R2-R — fresh independent final review — BLOCKED until V**
   - Spawn independent `reviewer` agents named Astra, Sol, and Terra without
     giving them the prior classification or verdict.
   - Each returns only `PASS` or `NEEDS_REVISION`, plus required findings and
     severity. S0/S1 and release-blocking S2 findings require bounded fixes.

7. **UX3-7R2-P — commit, push, Production, smoke — BLOCKED until R PASS**
   - Stage only intended UX3-7/UX3-7R2 code, tests, docs, and evidence.
   - Commit, push normal history, confirm the Vercel Production deployment
     points to the pushed SHA, and run Production smoke including discovery,
     sticky navigation, feedback, step explanation, and core analysis.

### UX3-7R2 revision 1 resolution

- The Q45 result-table search burden is closed with a local normalized
  name/ID filter in `RaceResultsTable`; rank order and row selection remain
  unchanged.
- Rider discovery appearances are collected without an early cap, then sorted
  by meet date descending, category order, and stable IDs before the six-item
  public cap. Network completion order cannot hide a newer appearance.
- Sticky navigation keeps only the compact return/category context rows fixed;
  race title, results, and provenance remain in normal flow to protect the
  narrow viewport.
- Series options are ordered by a local deterministic north-to-south sequence
  after season filtering, with `全日本` first and `もみじ` grouped in the
  中国 region. Raw series values and URL state remain unchanged; unknown
  values remain visible after the known sequence in code-point order.

### Verification commands

`npm test`; `npx tsc --noEmit`; `npm run lint`; `npm run build`; and
`git diff --check`. Browser verification must also cover the exact viewport
set and the complete flow from the UX3-7R2 request.

### Resolved specification details

- The eight units are Q12, Q69, Q22, Q45, Q68, Q27-A category affordance,
  Q27-B feedback affordance, and Q03 step meaning. Q03's initial-chart clause
  and Q27-A can be marked already `CLEARLY CHANGED` only with final evidence;
  they remain in the 38-unit matrix.
- Sticky navigation is a replacement inside the existing `RaceHeader`, not a
  second layer. It exposes `listHref` with only season/series context and the
  existing category selector; direct race links return to `/` and race query
  state is not copied to the list.
- Rider discovery uses a pure index-builder seam plus a Route Handler. The
  normalized query threshold is two Unicode code points; IDs and names use the
  existing NFKC/whitespace/lowercase normalization. The index is grouped by
  rider ID, scans unique race IDs with concurrency 24 and a 20-second budget,
  caches only a completed index for 10 minutes, returns 20 riders and six
  newest appearances per rider, and exposes complete/partial/503 contracts as
  written in DESIGN.md. Both data-quality states are searchable; the existing
  race page remains authoritative for analysis availability.
- The feedback action is rendered once as a non-sticky leading page utility;
  fixed desktop and mobile-footer variants are removed. Existing privacy,
  context snapshot, and return-path behavior remains.
- `stepAfter` and sparse measured values remain unchanged. The exact rank guide
  sentence is visible on the rank tab and present in its figure description.
- Existing dirty files are handled by patch-level staging. Unrelated feedback
  history, `test-results`, and unrelated UX3-2 input records are excluded.
- `RiderDiscoveryMatch` is public and exact: `riderId`, `name`, `dataQuality`,
  `totalAppearances`, and up to six newest `appearances` containing `meetId`,
  `meetName`, `meetDate`, `season`, `series`, `raceId`, `categoryId`, and
  `categoryName`. The response contains fields, not URLs; the client builds
  encoded links with the existing URL utilities.

### UX3-7R2 current closure status

The implementation, report, evidence, and automated validation tasks are
complete. The first independent final review round found and closed three
bounded issues: the Q45 current-results filter, deterministic newest
appearance ordering, and deterministic newest-appearance rider metadata. A
fresh final review round and the Production release gate remain the only open
tasks.

## UX3-7R3 bounded implementation plan

This plan is active for the Owner Human's 16 mandatory issues. Each issue is
tracked in the final report as `TODO` -> `IMPLEMENTED` -> `VERIFIED` and must
finish `PASS`. No UX3-8 work is allowed in this plan.

### Task graph

1. **UX3-7R3-S — specification audit — READY**
   - Two independent `spec_auditor` agents inspect PRODUCT.md, the active
     UX3-7R3 design section, this plan, SPEC_AUDIT.md, and relevant source.
   - They report only implementation-significant ambiguities or missed
     existing contracts; they do not edit code.

2. **UX3-7R3-DATA — official lap metadata and gap regression — BLOCKED until S**
   - Owner: viewer `lib/types.ts`, `lib/dataSource.ts`, `lib/dataTransform.ts`,
     `components/GapChart.tsx`, data tests; collector `lib/types.ts`,
     `lib/parseRaceHtml.ts`, parser tests, and only the two regenerated target
     JSON payloads if required.
   - Add optional validated `raceLapNumbers` from the official lap-table
     header, prefer it in the viewer without fabricating rider laps, preserve
     exact finite zero gap values, and add B-02/B-03/B-04 plus generalized
     DNF/lap-down and zero-value tests. For B-04, the source-backed
     KNS-256-011 P2 measured-lap gaps are the nonzero sequence `+0.9, +16,
+20.6, +24.1, +27.5, +23.9, +4.9`; this target sequence is distinct from
     the generalized exact-zero regression. The viewer regression must also
     inspect the actual `GapChart`-generated Recharts `LineChart.props.data`
     payload, including P2 at lap 2.
   - Do not edit UI disclosure files, home routing, unrelated collector dirty
     files, or use race-ID conditionals.

3. **UX3-7R3-HOME — filters, scroll, and search alignment — BLOCKED until S**
   - Owner: `components/MeetSelector.tsx`, `components/RiderDiscovery.tsx`,
     and focused URL/UI regression tests.
   - Preserve season and series together, add `{ scroll: false }` to home
     query navigation, and align the rider-search form at desktop widths.
   - Do not edit race analysis/disclosure components or data transforms.

4. **UX3-7R3-DISCLOSURE — shared disclosure and analysis UI — BLOCKED until S**
   - Owner: new `components/Disclosure.tsx` plus
     `ChartDetailPanel.tsx`, `LapDetailDisclosure.tsx`,
     `RaceResultsTable.tsx`, `MobileComparisonDisclosure.tsx`,
     `AnalysisControlDeck.tsx`, `ComparisonRiderPicker.tsx`,
     `RiderSelector.tsx`, and `ChartTabs.tsx`.
   - Implement D-02 through D-10 and M-02 using the approved shared disclosure
     language, remove internal table scroll and obsolete skip/title UI, and
     preserve chart/result semantics and selected comparison state.
   - Do not edit home routing or data-source/transform files.

5. **UX3-7R3-INTEGRATION — report/evidence/verification — BLOCKED until
   DATA, HOME, and DISCLOSURE**
   - Reconcile code and tests, create the mandatory report and exact-viewport
     evidence, run the complete functional flow and data regressions, and
     record all 16 individual results plus MR/POS/S0--S4.

6. **UX3-7R3-REVIEW — independent release review — BLOCKED until
   INTEGRATION**
   - Spawn a fresh named `reviewer` and require a line-by-line review of all
     16 Owner IDs against DESIGN.md, actual implementation, automated tests,
     and evidence. `NEEDS_REVISION` creates bounded revision tasks and repeats
     validation/review within the protocol limit.

7. **UX3-7R3-RELEASE — commit, push, deploy, Production verification —
   BLOCKED until REVIEW PASS**
   - Inspect status/diff and stage only intended changes; commit and push normal
     history. Confirm Vercel deployment, run Production smoke including the
     required URLs/viewports, update the report/evidence, then commit/push the
     release evidence update if needed. Only then set the loop phase to DONE.

# DATA-1 implementation plan — Three-Season Historical Data Expansion

## Task graph

### DATA-1-A — Source inventory and season resolution — DONE

- Objective: confirm the official season identifiers and baseline counts before
  collection.
- Scope: inspect `data.cyclocross.jp/meet`, existing collector metadata, and
  current viewer runtime sources; record the inventory artifact.
- Files/components: DATA-1 design/report and collector inventory tooling only.
- Dependencies: none.
- Do not change: viewer UX or existing generated data.
- Acceptance: source labels resolve to `2023-24`, `2024-25`, `2025-26`; baseline
  is recorded as 1 season / 66 events / 1,192 races; missing or duplicate
  selector options fail explicitly.
- Verification: source inventory command and source-page spot checks.

### DATA-1-B — Season-aware collector discovery — READY

- Objective: discover all categories for an explicitly requested source season
  using the official selector mapping.
- Scope: collector `scripts/discover.ts`, `lib/raceConfig.ts`, and focused
  collector tests.
- Dependencies: DATA-1-A.
- Do not change: existing parser semantics or unrelated workflow changes.
- Acceptance: `--season YYYY-YY` fetches the matching source season, merges by
  stable IDs, is idempotent, records structured failures, and retains current
  discovery behavior. Existing files are skipped by default; `--force` is the
  only refresh override.
- Verification: collector tests and targeted discovery dry run.

### DATA-1-C — Historical collection, normalization, and validation — BLOCKED by DATA-1-B

- Objective: collect and validate historical race HTML using the current parser
  contract and generate the inventory and rider index.
- Scope: collector collection/index/validation code, generated `meets.json`,
  `races.json`, `data/race-*.json`, and focused fixtures/tests.
- Dependencies: DATA-1-B.
- Do not change: viewer presentation or existing user-owned collector diffs.
- Acceptance: all target event/category records are available where the
  official source provides them; result-only races are retained honestly;
  unsupported source statuses are counted but never misrepresented; reruns
  produce no duplicate IDs; deterministic `inventory.json` and
  `rider-index.json` report integrity counts; required failures make the
  release command fail.
- Verification: collector test/typecheck plus integrity validator.

### DATA-1-D — Viewer historical index integration and regression tests — BLOCKED by DATA-1-C

- Objective: make historical rider search efficient while preserving the
  existing meet/race data boundary and URL contract.
- Scope: `lib/dataSource.ts`, `lib/riderDiscovery.ts`, rider-search route,
  tests, and historical regression fixtures.
- Dependencies: DATA-1-C.
- Do not change: layout, chart, control, disclosure, and mobile components.
- Acceptance: search includes historical riders and links to stable historical
  races; fallback behavior remains controlled and bounded if the additive index
  is absent or invalid; stale index and live scan are never merged.
- Verification: viewer tests, typecheck, lint, and build.

### DATA-1-E — Report and release verification — BLOCKED by DATA-1-D

- Objective: document inventory, counts, source cross-checks, representative
  fixtures, performance, deployment, and remaining limitations.
- Scope: `docs/data/data-1-three-season-historical-expansion.md` and any small
  machine-readable inventory artifact.
- Dependencies: DATA-1-C and DATA-1-D.
- Do not change: prior history documents or unrelated dirty files.
- Acceptance: report contains all requested sections and before/after counts;
  records both repository commit SHAs, reviewer PASS, and separate
  collector/viewer commits pushed without force in the approved order.
- Verification: full required command set, browser checks at 1440x900 and
  390x844, production smoke, and `git diff --check`.

## Required validation commands

Viewer:

```text
npm test
npx tsc --noEmit
npm run lint
npm run build
git diff --check
```

Collector:

```text
npm test
npm run typecheck
git diff --check
```

## Representative verification set

The final set will include at least two events from each target season and
will cover a normal race, a large field, a multi-lap race, a lap-down case, and
a DNF case when the official source exposes those cases. Existing regression
fixtures remain mandatory.

## DATA-1 execution status (2026-09-12)

- DATA-1-A source inventory and season resolution: DONE.
- DATA-1-B season-aware collector discovery: DONE.
- DATA-1-C historical collection, normalization, validation, and artifacts: DONE.
- DATA-1-D viewer rider-index integration and historical regression tests: DONE.
- DATA-1-E report, browser verification, review, commit, push, and deployment:
  IN_PROGRESS.
- Source-listed events without a race detail page remain recorded in the
  collector's non-blocking `discovery-failures.json` diagnostic; strict
  inventory validation has zero required failures.

## LAPOUT-1 additive annotated-rank contract implementation plan (2026-09-14)

This is a bounded cross-repository plan for the LapOut / 80%Out rank-cell
contract in `docs/PRODUCT.md` and `docs/DESIGN.md`. It starts before code
implementation. The viewer docs are the cross-repo source of truth because the
collector repository has no equivalent standard-doc set.

### Dependency order and task graph

1. **LAPOUT-1-VIEWER-GUARD — additive compatibility guard — READY**
   - Objective: extend the viewer's boundary types/shape guard to accept only
     the exact optional `officialPositionLabel` and `annotated-rank` shape,
     while preserving legacy payloads and invalid-data handling.
   - Scope: viewer types/data-source/data-transform and focused tests only;
     render the official label as text and preserve existing selection,
     chart, URL, DNF/lap-down, all, route, and error semantics.
   - Do not change: collector files, generated data, unrelated UI, routes,
     dependencies, or security boundaries.
   - Acceptance: pure numeric remains `finished`, literal DNF remains `dnf`,
     an annotated graphable rider is eligible for primary/fixed/±N/chart/URL
     restoration, and malformed/unknown statuses are rejected safely.
   - Verification: focused viewer tests, `npm test`, `npx tsc --noEmit`,
     `npm run lint`, `npm run build`, and `git diff --check`; independent
     reviewer `PASS`; normal viewer commit/push before the next task.

2. **LAPOUT-1-COLLECTOR-PARSER — parser/type/diagnostic support — BLOCKED
   until VIEWER-GUARD is released**
   - Objective: parse rank-cell DOM `textContent` into numeric internal rank,
     exact status, and non-HTML official label according to the approved
     grammar; retain diagnostic counts for non-numeric-leading statuses.
   - Scope: collector parser/types/tests and parser-owned fixtures/data only.
     Full-width normalization, if used, is explicit and numeric-only.
   - Do not change: unrelated dirty collector work, viewer files, scraper
     boundaries, generated rows by hand, or unsupported-status semantics.
   - Acceptance: numeric, DNF, annotated (including `LapOut`/`80%Out` and an
     unknown suffix), malformed, DNS/DSQ/OTL/unknown cases have deterministic
     tests and no HTML label path; legacy payload output remains compatible.
   - Verification: collector `npm test`, `npm run typecheck`,
     `npm run build-artifacts` (integrity/artifact validation), and
     `git diff --check`.

3. **LAPOUT-1-REGENERATE — source-backed data publication — BLOCKED until
   COLLECTOR-PARSER**
   - Objective: regenerate the affected race JSON from official source HTML
     using the released parser and verify the additive fields.
   - Scope: only parser-owned regenerated payloads and release diagnostics;
     preserve deterministic ordering, valid checkpoints, no post-final-lap
     inference, same-lap-only gaps, and existing DNF/lap-down semantics.
   - Acceptance: official labels are preserved as textContent, annotated rows
     with valid data are graphable, unsupported source rows remain diagnostics,
     and no generated JSON is manually patched.
   - Verification: `npm run build-artifacts` integrity validation,
     representative source cross-checks, collector tests/typecheck, and a
     separate collector commit SHA recorded without force push.

4. **LAPOUT-1-VIEWER-DATA-SMOKE — integration and release evidence — BLOCKED
   until REGENERATE**
   - Objective: verify old and new payloads together, including table/picker
     official labels, primary/fixed/±N/chart/URL restoration, missing data,
     DNF/lap-down, all `<= 8`, and same-lap gap behavior.
   - Scope: focused viewer regression tests, browser smoke, and release
     documentation/evidence; no unrelated product redesign.
   - Acceptance: viewer required checks and browser smoke pass at the existing
     desktop/mobile coverage, and the public routes/error recovery/security
     contract remains intact.
   - Verification: viewer `npm test`, `npx tsc --noEmit`, `npm run lint`,
     `npm run build`, `git diff --check`, and final Production smoke after the
     new data is publicly reachable.

### Release completion conditions

The contract is not complete on local tests alone. Completion requires both
repository SHAs, normal non-force pushes, independent reviewer `PASS`, a READY
Production deployment of the viewer after the collector data is reachable, and
recorded Production smoke for an old payload and representative annotated
payload. Any failure or unknown status remains explicit; no hook/runtime state,
old history document, or unrelated worktree change may be fabricated, reset,
or removed.

## LAPOUT-1B known numeric-less exclusions — bounded collector follow-up (2026-09-15)

This is a documentation-first contract extension to the LapOut work. It must be
resolved in the viewer standard docs before the collector correction starts.
The existing known-excluded diagnostic statuses (`?`, `DNS`, `DSQ`, `OTL`) are
preserved, and exactly `FIN`, `FIN/OPEN`, `DNS/OPEN`, and `DNF/OPEN` are added
as non-fatal numeric-less exclusions.

### Evidence and bounded semantics

- The 2023-24 force-regeneration review found 21 strict failures covering 37
  rows: `FIN` (4), `FIN/OPEN` (19), `DNS/OPEN` (8), and `DNF/OPEN` (6).
- No separate numeric rank column was found for these rows. All four labels are
  admitted as known numeric-less diagnostic exclusions.
- The four labels are not accepted into `riders`, `finalPosition`,
  `officialPositionLabel`, chart series, or graphable selection; their status
  counts remain in inventory diagnostics and are non-fatal to strict validation.
- The exact standalone `DNF` branch remains unchanged: literal `DNF` is still
  imported as the existing DNF rider and retains its existing graphability.
  The known numeric-less exclusions must not be absorbed before that parser
  branch.
- All other unknown or malformed inputs, including control-character and
  overflow values, remain strict-fatal. The annotated-rank positive
  numeric-prefix contract is unchanged.

### Ordered work and gates

1. Review the artifacts and tests that produced the evidence above before
   changing the collector.
2. Force-regenerate `2024-25` from the beginning, then force-regenerate
   `2025-26` from the beginning. Check `2023-24` against the new validator for
   strict consistency. Preserve deterministic outputs and diagnostics.
3. Keep intermediate diffs and temporary preloaded data private; do not publish
   either form.
4. After every target is strict and the review is complete, use normal
   collector/viewer commits and pushes, verify the Raw artifacts, and run the
   viewer Production smoke. No viewer code, tests, or configuration change is
   included in this bounded documentation task.

### LAPOUT-1B completion conditions

Completion requires the four standard docs to agree on the existing known set
plus the exact four-label numeric-less exclusion set, collector tests and strict artifact validation
to pass, the standalone `DNF` and annotated-rank regressions to remain green,
and the separate collector/viewer SHAs plus Raw and Production smoke evidence
to be recorded. Unknown or malformed input may not be made non-fatal by this
follow-up.

## LAP-REG-1 confirmed lap-time regression — bounded parser/data gate (2026-09-15)

This is an additive regression-control record. It does not authorize viewer
code, collector code, generated-artifact edits, or publication in this
documentation-only task. The confirmed failure mode is that a global C0
sentinel was replaced with LF, leaving all lap-time values `null` in affected
generated artifacts.

### Required regression coverage

- Sentinel detection is exact. Whitespace, including LF and whitespace-only
  source cells, is excluded from the sentinel grammar and cannot become a
  sentinel, clock value, zero, or inferred lap.
- Keep source-backed regression fixtures for newline-delimited time values and
  representative races `24579` and `25888`. Clock-like source values in each
  fixture must survive normalization as non-null usable measured laps; missing
  or invalid cells remain missing and are not interpolated.
- Add a hard quality gate with the exact predicate
  `clock-like source values >= 1 AND accepted riders >= 1 AND usable laps == 0`.
  When it holds, strict artifact validation fails; a structurally valid JSON
  file does not waive this gate.

### Safe recovery and ordered execution

1. Stop immediately on the sentinel/LF symptom or the zero-usable-lap gate;
   do not publish the artifact or any intermediate/partial output.
2. Restore the generated artifacts from the last known-good `origin` revision
   before any regeneration attempt. Do not hand-edit generated JSON or rerun
   on top of contaminated local output.
3. Correct the parser, regenerate from the restored origin artifacts/source,
   and run the newline-time, `24579`, `25888`, and zero-usable-lap checks.
4. Only after strict validation and review pass may normal repository
   publication and the downstream Raw-source/viewer Production checks proceed.

### Completion conditions

The regression is closed only when the three named fixtures preserve usable
lap times, whitespace is excluded from sentinel matching, the
clock-like/accepted-rider/zero-usable-lap case fails strict validation,
generated artifacts are proven to start from restored origin output, and no
unreviewed output has been published.

## UX3-7R3-FOLLOWUP — Desktop rider close affordance and active chart tab visibility

This bounded follow-up is authorized by the matching design and audit
sections dated 2026-09-18. It is limited to two existing presentation
boundaries and must not be combined with UX3-8 or any new data/routing work.

### Task graph

1. **UX3-7R3-F-A — Desktop rider close affordance — READY**
   - Objective: add an explicit upper close toggle to the open Desktop inline
     `RiderSelector` list.
   - Scope: `components/RiderSelector.tsx` and its focused behavior test only.
   - Acceptance: the selected rider name and close affordance are visible in a
     44px-class control; pointer, Enter, Space, and Escape close the list;
     search resets; focus returns to the compact trigger; existing
     `aria-expanded`/`aria-controls`, selection, URL/history, and mobile modal
     behavior remain unchanged.
   - Do not change: data contracts, URL helpers, comparison state, mobile
     layout, shared disclosure, or chart internals.

2. **UX3-7R3-F-B — Active chart tab visibility — READY**
   - Objective: make the selected metric visually unambiguous and announce it
     at the point of use.
   - Scope: `components/ChartTabs.tsx`, existing tab-focused test coverage, and
     only the bounded design/report/audit records for this follow-up.
   - Acceptance: the active trigger has filled treatment, bold text, and a
     2–3px underline, while the chart context visibly reads `表示中: 指標名`;
     all four tab keys, URL/history state, accessible tab semantics, chart
     data, lap state, mobile tab-strip behavior, and shared `ui/tabs` behavior
     remain unchanged.
   - Do not change: metric formulas, reading-guide semantics, route/query
     contracts, mobile design, or production dependencies.

3. **UX3-7R3-F-V — Focused integration and required validation — BLOCKED until
   F-A and F-B**
   - Verify the Desktop pointer/keyboard close flow, focus return, search reset,
     active-tab markup/styles, and the responsive no-overflow boundary. Record
     any evidence in the existing follow-up report/evidence location without
     modifying historical UX3-7R3 evidence.
   - Run `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build`,
     `git diff --check`, and the existing 1440x900, 1280x720, 390x844, and
     320px-class browser smoke checks.

### File boundary

The implementation may touch only the two named components, focused tests,
and the bounded follow-up report/evidence plus the three standard docs. Do not
edit collector files, route/data transforms, package/config files, shared
mobile/disclosure components, or prior history documents for this follow-up.

## RANK-PERCENT-1 — viewer-derived rank percentage (2026-09-23)

### Objective and scope

Add the source-style integer `順位%` to the existing results and selected-rider
surfaces without changing the collector contract, route state, or status
semantics. Derive it from the accepted starter rows already present in
`RaceResult.riders`.

### Implementation units

1. Add a pure rank-percentage transform using
   `floor(finalPosition / starterCount * 100)` with safe positive bounds, plus
   a rider-level helper that excludes literal DNF rows.
2. Add one focused `順位%` column beside `順位` in the results table, with
   compact widths so the narrow-screen layout stays usable. Align numeric
   columns (`順位`, `順位%`, `結果`) to the right and textual columns
   (`選手`, `状態`) to the left in both headers and rows.
3. Expose the same value only inside the selected rider's existing rank block.
   Keep annotated official
   labels opaque and use their validated numeric `finalPosition` only for the
   derived percentage.
4. Add focused transform, rendered-table, and summary regression coverage for
   source examples, cutoff annotations, DNF omission, and invalid bounds.

### Acceptance and verification

- Rank 1/23/24/66 of a 69-starter category render as 1%/33%/34%/95%.
- Annotated `80%Out` rows receive a percentage from their numeric rank.
- DNF and absent DNS rows do not receive a rank percentage; DNF internal
  `finalPosition` is never rendered as an official rank.
- No upstream field, production dependency, route/query key, chart meaning,
  error taxonomy, or mobile horizontal-overflow contract changes. Other
  viewer surfaces retain their existing intentional alignment.
- Run `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build`, and
  `git diff --check`.
