# Mobile lap detail table fix

## Status

Implemented as a bounded presentation fix. The upstream data contract,
lap-time calculations, URL state, and desktop analysis flow are unchanged.

## Problem and decision

On mobile, `LapDetailTable` used a two-column grid while rendering four base
cells per lap. CSS therefore placed one logical lap across two visual rows.

The table now uses the same explicit grid columns for its header and data rows
at every breakpoint. On narrow screens, it uses a compact responsive grid with
no horizontal scroll region or wide minimum width, so each lap remains one row
inside the phone viewport. Mobile headers use shorter labels and cells use
tighter spacing while keeping the full labels available to assistive
technology. Fixed comparison columns also use compact signed values on mobile;
their full explanation remains available in the cell label and desktop view.

Mobile cell labels remain available to assistive technology, while the visible
header supplies the column names. Empty measured-lap states keep their
existing copy and do not receive the wide-row treatment.

## Verification

- Focused lap-detail presentation tests pass.
- Full test suite passes with 211 tests.
- TypeScript, lint, production build, and `git diff --check` pass.
- At 390px and 320px viewport widths, the page and lap-detail table have no
  horizontal overflow, and the first data row remains one compact row.
- At 1024px, the compact mobile rules are removed, the full desktop labels and
  column widths remain available, and the table has no horizontal overflow.
- Local browser verification reports no console errors or warnings.
