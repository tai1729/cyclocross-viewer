# Mobile lap detail table fix

## Status

Implemented as a bounded presentation fix. The upstream data contract,
lap-time calculations, URL state, and desktop analysis flow are unchanged.

## Problem and decision

On mobile, `LapDetailTable` used a two-column grid while rendering four base
cells per lap. CSS therefore placed one logical lap across two visual rows.

The table now uses the same explicit grid columns for its header and data rows
at every breakpoint. On narrow screens, the table has a local horizontal
scroll region with a bounded minimum width, so each lap remains one row while
all values stay readable. The scroll region uses paint containment so its
wide content does not create page-level horizontal overflow.

Mobile cell labels remain available to assistive technology, while the visible
header supplies the column names. Empty measured-lap states keep their
existing copy and do not receive the wide-row treatment.

## Verification

- Focused lap-detail presentation tests pass.
- Full test suite passes with 211 tests.
- TypeScript, lint, production build, and `git diff --check` pass.
- At 390px and 320px viewport widths, the page has no horizontal overflow;
  the lap-detail region is horizontally scrollable and its first data row is
  37px high as one row.
- At 1024px, the table is not horizontally scrollable and the desktop layout
  remains available.
- Local browser verification reports no console errors or warnings.
