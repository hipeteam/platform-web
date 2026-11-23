# Phase P0 — UI/UX Baseline Audit Report (320px, Light/Dark, axe-core)

- **Date:** 2026-11-23
- **Spec:** `tests/playwright/ui-ux-baseline-audit.spec.ts`
- **Command:** `npx playwright test tests/playwright/ui-ux-baseline-audit.spec.ts --reporter=list`
- **Matrix:** 8 public routes × 2 themes (`light`, `dark`) × 2 Playwright projects (`chromium` 1280×720, `mobile-320` 320×800) = **32 test cases**

## 1. Summary Matrix (Post-P0 Quick Fixes)

| Route | Desktop Light | Desktop Dark | 320px Light | 320px Dark | Overflow | `pageerror` | Critical | Remaining Serious (Deferred) |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | --- |
| `/` (Daylight) | PASS | PASS | PASS | PASS | 0 | 0 | 0 | `color-contrast` (light/mobile-dark), `aria-prohibited-attr` (1 node) |
| `/games` (Game Hub) | PASS | PASS | PASS | PASS | 0 | 0 | 0 | None (0) |
| `/hub` (Extension Hub) | PASS | PASS | PASS | PASS | 0 | 0 | 0 | None (0) |
| `/table-schema` | PASS | PASS | PASS | PASS | 0 | 0 | 0 | None (0) |
| `/backlog2redmine` | PASS | PASS | PASS | PASS | 0 | 0 | 0 | None (0) |
| `/bonkimals` | PASS | PASS | PASS | PASS | 0 | 0 | 0 | None (0) |
| `/anima-arena` | PASS | PASS | PASS | PASS | 0 | 0 | 0 | `color-contrast` (2 chips), `scrollable-region-focusable` (mobile-320 dialog) |
| `/admin/login` | PASS | PASS | PASS | PASS | 0 | 0 | 0 | None (0) |

## 2. Issues Found & Fixed Directly in Phase P0

All `critical` axe-core violations and small `serious` ARIA label gaps were fixed surgically:

1. **`/table-schema` — Critical `label` violation (`src/pages/TableSchemaPage.tsx`)**
   - Added `inputProps={{ 'aria-label': ... }}` to the version search `TextField` and the read-only Chrome Web Store description `TextField`.
2. **`/` (Daylight) — Critical `button-name` on Fortune modal (`src/features/daylight/components/DayFortuneCard.tsx`)**
   - Added bilingual `aria-label` to the dialog close `IconButton`.
3. **`/` (Daylight) — Critical `button-name` & `label` on Daily Goals (`src/features/daylight/components/utility/DailyGoalsView.tsx`)**
   - Added bilingual `aria-label` to goal completion `Checkbox` inputs, goal delete `IconButton`s, new-goal `TextField`, add-goal `Button`, and the `LinearProgress` bar.
4. **`/` (Daylight) — Critical `button-name` & Serious `aria-prohibited-attr` on Weather refresh (`src/features/daylight/components/WeatherCard.tsx`)**
   - Added `describeChild` on `Tooltip` and bilingual `aria-label` directly on the refresh `IconButton`.
5. **`/` (Daylight) — Serious `aria-progressbar-name` on Hydration tracker & Route fallback (`src/features/daylight/components/utility/WaterTrackerView.tsx`, `src/routes/app-router.tsx`)**
   - Added `aria-label` to `LinearProgress` in `WaterTrackerView` and `CircularProgress` in `RouteLoadingFallback`.

## 3. Known Serious Violations Deferred to Phase P1–P6

These are enforced against regression by `knownSeriousRules` in `tests/playwright/ui-ux-baseline-audit.spec.ts` (zero new serious rules allowed anywhere; 6 of 8 routes enforce strict `0` serious violations):

- **Phase P1 / P2 (Design Tokens & Daylight Visual Polish):**
  - `/` (`color-contrast`): 11–29 nodes in Light mode and 15 nodes on mobile-320 Dark mode (chiefly muted captions, amber/emerald chips, and low-contrast secondary labels inside Daylight cards).
  - `/` (`aria-prohibited-attr`): 1 node (`.css-10kpww7`, `Tooltip` wrapping a non-interactive container in Daylight).
- **Phase P5 / P6 (Anima Arena & Modal Accessibility Polish):**
  - `/anima-arena` (`color-contrast`): 2 warning/status `MuiChip` labels across Light & Dark modes.
  - `/anima-arena` (`scrollable-region-focusable`): 1 `MuiDialogContent-root` on `mobile-320` needing `tabIndex={0}` for keyboard scrolling.
