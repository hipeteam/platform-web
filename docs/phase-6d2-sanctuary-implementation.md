# Phase 6D-2 — Sanctuary & Habitat UX Redesign Implementation

## Status

READY — PHASE 6D-2 COMPLETE

## Problems Found

- **Problem:** `HabitatNextStep` onboarding CTA overlapped/collided with habitat header/status in Sanctuary, risking reachability/readability on small/short viewports (P1/P2 responsive/layout).
  - **Root cause:** `CampaignOnboarding.tsx` rendered the CTA as `position:absolute; left:12; top:72; zIndex:40` and `BeastSanctuary.tsx` mounted it inside the 3D viewport overlay stack.
  - **Fix:** Moved `HabitatNextStep` into stable hierarchy (in-flow inside sanctuary feedback/status region above action feedback) and removed absolute viewport anchoring in `CampaignOnboarding.tsx`; added short-viewport header constraint in `BeastSanctuary.tsx` (`maxHeight`/overflow on xs and `@media (max-height:700px)`) to keep controls reachable without overlap.
  - **Verification:** Targeted lint + `npm run typecheck` pass; runtime DOM-rect checks (deterministic seeded state, dialogs resolved) at 1280x800, 768x1024, 390x844, 320x700, 390x560 showed no horizontal overflow and no `HabitatNextStep`/primary-CTA overlap (`overlaps:false`, screenshots `C:\Users\HiepNC\AppData\Local\Temp\kilo\final-overlap-fixb-*.png`).

- **Problem:** Initial final QA/bootstrap hung and could not reach Sanctuary interactions when blocking startup dialogs appeared.
  - **Root cause:** Unhandled legitimate startup/recovery flows (starter claim/summon/reveal, starter welcome, `Đền bù cấp`/`squishResult` from level-reset/squish migrations when seed/state mismatched, lazy `Đang tải…`) plus missing bounded readiness markers/dialog resolution in temporary harness.
  - **Fix:** Temporary QA bootstrap (non-repo) seeded deterministic existing state/flags from source patterns (`tests/playwright/anima-arena.spec.ts`, `beastInventoryService` keys) and resolved any startup dialogs via real UI actions with bounded Sanctuary markers (no `networkidle`).
  - **Verification:** Probe reached Sanctuary marker in bounded time; `sanc-qa-final.json` (partial) and `sanc-qa-followup.json` (complete, ~77s) captured runtime flows/evidence.

- **Audit (no actionable Sanctuary fix required):** Primary CTA context, locked/unlock dialog + Cancel, upgrade dialog + Cancel, AFK waiting/ready/collect (local deterministic), creature targeting/inspect focus sampling, Campaign “Chuồng & đội hình” → `/anima-arena/sanctuary`, `/anima-arena/beasts` regression, responsive no-overflow, and dialog open/dismiss behaviors verified via runtime evidence and/or existing implementation. Console/network items (`401 /api/auth/refresh`, prior `static-finch.glb ERR_ABORTED`, WebGL warnings) classified as unauth/local, likely nav-cancellation/env interruption, or GPU/env noise with no proven Sanctuary regression.

## Validation

- **Tests:** PASS — `npm test -- --run` (56 files, 416 tests).
- **Typecheck:** PASS — `npm run typecheck`.
- **Build:** PASS — `npm run build` (`vite build`; pre-existing chunk-size/plugin-timing warnings only).
- **Lint:** PASS (targeted, changed files) — `node ./node_modules/eslint/bin/eslint.js src/features/anima-arena/components/BeastSanctuary.tsx src/features/anima-arena/components/CampaignOnboarding.tsx src/pages/AnimaArenaPage.tsx src/features/anima-arena/components/CampaignIslandMap.tsx`. Full-repo lint has unrelated pre-existing failures (not Phase 6D-2).
- **Runtime:** PASS for audited Sanctuary flows — deterministic Playwright runs against `http://localhost:3000` (Chromium headless) verified entry/core UI, contextual CTA, locked preview + unlock dialog + Cancel, upgrade dialog + Cancel, AFK waiting/ready + collect mutation (local deterministic), creature/roaming focusable targets and inspect click sampling, real Campaign navigation to Sanctuary, `/anima-arena/beasts`, responsive 1280x800/768x1024/390x844/320x700/390x560 (no horizontal overflow), and HabitatNextStep/primary-CTA no-overlap after fix. Evidence (temp): `C:\Users\HiepNC\AppData\Local\Temp\kilo\` — `sanc-qa-final.json`, `sanc-qa-followup.json`, `qa-diag.json`, `final-*.png`, `final-overlap-fixc-*.png`.

## Remaining Limitations

- **Safe Confirm mutations intentionally not executed:** unlock/upgrade Confirm paths not forced to avoid unnecessary resource/persistence side effects in QA; dialog open + Cancel/no-mutation verified (existing service behavior unchanged).
- **Creature care semantics:** roaming selection/inspect and focus sampled; full pet/feed semantic mutation not forced beyond safe interaction (handlers preserved).
- **Keyboard/dialog a11y depth:** tab reachability and dialog open/Cancel/Escape sampled on MUI dialogs; full exhaustive tab order, focus-trap, and focus-restore not fully instrumented (no full WCAG claim).
- **Environment/network noise:** `401 /api/auth/refresh` (unauth local) and occasional WebGL/GPU warnings observed as environment behavior; prior `static-finch.glb ERR_ABORTED` not reproduced in completed follow-up and not proven a Sanctuary regression.

## Gameplay Safety

No gameplay, service, backend, persistence, AFK/unlock/upgrade formulas, capacity/roaming, feed/pet/cooldown/reward/progression, combat, PvP, Gacha, Faction Survival, or asset semantics changed. AFK collect runtime verification used the existing handler once in local deterministic state only.

## Scope

Phase 6D-3 NOT STARTED
