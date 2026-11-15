# UI/UX Audit — DevNexus Frontend

Status: PARTIAL

## Method
Screen-by-screen review using Playwright (Chromium + mobile-320), axe-core accessibility, visual inspection of screenshots.

## Screens Audited
COMPLETED — Playwright E2E ran against all routes. 28 passed, 30 failed, 2 skipped.

## Findings (confirmed)
- **P2 — Mobile horizontal overflow**: NAV element scrollWidth 325px > 320px viewport on mobile-320 (table-schema.spec.ts:49). Layout shift on narrow mobile.
- **P2 — Slither button not visible**: `getByTestId('slither-button')` and "Vào trận" button not found on `/anima-arena` (anima-arena.spec.ts:16, :25). Button may require auth or game state precondition.
- **P2 — Faction Survival prototypes missing heading**: "Faction Survival Warfare" heading not found on `/__prototypes/faction-survival-art`, `/__prototypes/faction-survival-hud`, `/__prototypes/faction-survival-map`. Dev-only prototype routes may be broken or heading text changed.
- **P2 — Realtime requires auth**: "signed in/đã đăng nhập" label not found on faction-survival-realtime (spec.ts:209). Auth gate not yet satisfied in test flow.
- **P2 — game-hub realtime**: "game room/phòng chơi" heading not found on `/games/faction-survival` (game-hub.spec.ts:20); connect button timeout (spec.ts:34).
- **P1 — batch12-verification connection refused**: `ERR_CONNECTION_REFUSED` at `http://localhost:3001/games/faction-survival` (16 tests). Faction Survival separate server on port 3001 not running; test targets wrong URL or server missing.

## Accessibility
@axe-core/playwright installed but axe checks not yet run against screens.

## Responsive
playwright.config.ts includes `mobile-320` project (320x800 viewport) — executed. Mobile overflow found above.

## Next
Run axe-core accessibility checks on key screens; investigate failed test root causes.