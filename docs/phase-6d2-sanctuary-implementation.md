# Phase 6D-2 — Sanctuary & Habitat UX Redesign Implementation

**Status:** `IN PROGRESS — PHASE 6D-2` (Sanctuary UI implementation complete in approved scope; deterministic QA bootstrap unblocked runtime interactions and closed most remaining evidence gaps. Production code unchanged in this pass. A few flows remain PARTIALLY VERIFIED/SOURCE-ONLY due to safe-mutation constraints, DOM detectability, or non-instrumented a11y details; no Sanctuary-specific blocker identified.)

## Scope
- Phase 6D-2 Sanctuary/Habitat UX redesign only. No Phase 6D-3 work started.
- No gameplay/service/backend/persistence/economy/AFK formula/upgrade-unlock rule/capacity/cooldown/reward/progression/combat/PvP/asset changes.

## Runtime Environment
- **Frontend command:** `npm run dev` (`vite`, port 3000 per `vite.config.ts`; `/api` proxy from `VITE_API_URL` or default `http://localhost:8000`).
- **Observed server:** Vite dev server responsive at `http://localhost:3000`. Direct `127.0.0.1` shell curl timed out in some checks while localhost/Playwright worked (IPv4/IPv6 resolution behavior in environment).
- **Browser automation:** Playwright Chromium headless (`file:///.../node_modules/playwright/index.mjs`) against `http://localhost:3000` with deterministic local/session storage seeding and bounded waits (no `networkidle`). Real UI used to resolve any startup dialogs.
- **QA scripts (temporary, non-repo):**
  - `C:\Users\HiepNC\AppData\Local\Temp\kilo\sanctuary_final_qa.mjs` (initial final harness; reached Sanctuary but hung mid-run, partial `sanc-qa-final.json`, evidence through locked dialog/cancel).
  - `C:\Users\HiepNC\AppData\Local\Temp\kilo\sanctuary_final_followup.mjs` (bounded follow-up; completed, `sanc-qa-followup.json`).
  - Probe: `C:\Users\HiepNC\AppData\Local\Temp\kilo\qa_diag.mjs` (`qa-diag.json`, `diag-plain.png`, `diag-seeded.png`).
- **Evidence (temp, `C:\Users\HiepNC\AppData\Local\Temp\kilo\`):**
  - Prior: `sanc-1280x800.png`, `sanc-768x1024.png`, `sanc-390x844.png`, `sanc-320x700.png`, `sanc-390x560.png`, `beasts-1280x800.png`, `sanc-1280x800-focus.png`, `campaign-to-sanctuary.png`, `sanc-qa-results.json`, `sanc-qa-targeted.json`.
  - Final probe/bootstrap: `final-probe-seeded.png`, `qa-diag.json`.
  - Campaign/nav: `final-campaign-1280.png`, `final-campaign-to-sanctuary.png`.
  - Core/locked/upgrade/AFK/keyboard/overlap: `final-sanctuary-core.png`, `final-locked-preview.png`, `final-unlock-dialog.png`, `final-unlock-cancel.png`, `final-upgrade-state.png`, `final-upgrade-dialog.png`, `final-upgrade-cancel.png`, `final-afk-ready.png`, `final-afk-after-collect.png`, `final-keyboard-targeting.png`, `final-overlap-768x1024.png`, `final-overlap-390x844.png`, `final-overlap-320x700.png`, `final-overlap-390x560.png`.
  - JSON: `sanc-qa-final.json` (partial, in-progress snapshot), `sanc-qa-followup.json` (complete).

## QA Bootstrap Diagnosis (blocking startup state)

- **Blocking startup state observed:** plain Sanctuary load can present starter claim/onboarding flow (prompt/summon/reveal) or `starterWelcomeBeasts`; seeded/high-level/migration-incomplete states can present compensation/recovery modal **`Đền bù cấp`** driven by `squishResult` (`checkAndApplyLevelResetLv1` / `checkAndApplyLevelSquish`) and a lazy-load **`Đang tải…`** fallback. These blocked interaction until resolved.
- **Root cause:** `src/pages/AnimaArenaPage.tsx` initializes `squishResult`, `fullResetResult`, `starterWelcomeBeasts`, and `starterClaimed/starterClaimStep` from `beastInventoryService` on mount/effects; dialogs render as blocking MUI `Dialog`s (`!starterClaimed`, `Boolean(starterWelcomeBeasts)`, `Boolean(squishResult)`). Incomplete/mismatched seed state (e.g. Lv>1 beasts without reset/squish migration flags, missing starter/welcome flags) triggers legitimate recovery UI. Initial harness lacked deterministic bootstrap + dialog resolution + explicit Sanctuary marker waits, causing hangs.
- **Source-inspected keys/behavior (no invented keys):** `STORAGE_KEY_STARTER_CLAIMED` (`anima_beasts_starter_claimed_v1`), `STORAGE_KEY_STARTER_WELCOME` (`anima_beasts_starter_welcome_v1`), full-deploy/reset/level-cap migrations (`anima_beasts_full_deploy_reset_v6_migrated`, `anima_beasts_reset_lv1_v1_migrated`, `anima_beasts_level_cap_v1_migrated`, plus prior versions), `devnexus_clean_slate_epoch`, core keys (`anima_beasts_inventory_v1`, `anima_beasts_resources_v1`, `anima_beasts_active_team_v1`, `anima_beasts_unlocked_biomes_v1`, `anima_beasts_biome_levels_v1`, `anima_beasts_last_afk_time_v1`, stage/progress/checkin/pity keys) per `src/features/anima-arena/services/beastInventoryService.ts` and existing Playwright patterns in `tests/playwright/anima-arena.spec.ts`.
- **Existing state/fixture used:** patterns from `tests/playwright/anima-arena.spec.ts` (`devnexus_clean_slate_epoch`, starter claimed/welcome guest flags, full deploy reset v6 guest flag, `sessionStorage.anima_checkin_prompted_today`) combined with actual service storage keys read from source.
- **QA workaround:** temporary scripts seed deterministic local/session storage (guest-scoped migration/reset/level-cap flags, starter claimed+welcome, Lv1 beasts, explicit biomes/levels/resources/team/AFK/stage state) and, if any startup dialog appears, resolve it via **real UI actions** (`Nhận`/`Vào game`/close/Escape as applicable) before waiting for bounded Sanctuary markers (URL + primary CTA text + habitat/AFK/capacity text, no `networkidle`). Probe reached stable Sanctuary state in bounded time.
- **Production code changed:** **No** (QA scripts/temp artifacts + this doc only).

## Primary CTA Safety Check
- `primaryAction` (`BeastSanctuary.tsx`) derived from existing state only: locked biome → `requestUnlockBiome` (confirm dialog entry); AFK ready (`afkPeek.gold>0||afkPeek.food>0`) → `handleCollectAfk`; `currentBiomeLevel < 5` → `handleUpgradeBiome`; `resources.foodBait >= 1` → `handleDropFoodInHabitat`; else → `handleClickHabitatBeast(activeBeast)`.
- Feed fallback: single existing `handleDropFoodInHabitat` (`feedBeast(activeBeast.instanceId)` path). Pet fallback: single existing `handleClickHabitatBeast(activeBeast)` (`petBeast` path). No duplicate/unexpected side effects; label-consistent; no gameplay/service changes.

## Implemented (approved 6D-2 scope)
| ID | Result | Notes |
|---|---|---|
| S-P0-01 | Implemented | Contextual primary CTA (existing handlers/services only). |
| S-P0-02 | Implemented | Unified locked/upgrade presentation via existing confirm dialog/service calls. |
| S-P1-01 | Implemented | Stable zones (status/header, viewport, locked overlay, feedback, primary+secondary actions). |
| S-P1-02 | Implemented (presentation-only) | Local `inspectedRoamingId`; active care target vs inspected/team distinction; focusable/labeled roaming controls; existing select+pet behavior preserved. |
| S-P1-03 | Implemented (existing data) | AFK ready/waiting, `afkPeek.gold/food`, `afkPeek.hours/AFK_MAX_HOURS`; no fabricated ETA/calc. |
| S-P1-04 | Implemented (existing data) | Level, `roamingVisibleCount/maxRoamingCapacity` (`3+currentBiomeLevel`), upgrade cost `currentBiomeLevel*800`, next level/capacity. |
| S-P1-05 | Partially implemented/verified | `aria-label`s, keyboard-focusable roaming controls/Enter-Space, `aria-live` feedback, `habitatSummary`; runtime focus sampling done, full dialog focus-trap/restore not exhaustively instrumented. |
| S-P2-01 | Verified (layout) | Responsive flex/wrap/min tap targets; no horizontal overflow at tested breakpoints. |
| S-P2-02 | Implemented | Persistent in-session feedback from existing `actionFeedback`/service messages. |
| S-P2-03 | Implemented/verified | `AnimaArenaPage.tsx` → `/anima-arena/sanctuary`; `CampaignIslandMap.tsx` label `Chuồng & đội hình`; real UI click nav verified; `/anima-arena/beasts` intact. |
| S-P3-01 | Partially implemented | Existing dark sanctuary/MUI-aligned touched surfaces. |

## Runtime Evidence Matrix

| Flow | Result | Evidence | Notes |
|---|---|---|---|
| Sanctuary entry/render (header, viewport, primary/secondary actions, AFK/capacity/care/feedback) | VERIFIED | `final-probe-seeded.png`, `final-sanctuary-core.png`, `sanc-qa-final.json` (`sanctuary_bootstrap_probe`, `sanctuary_entry_core`), prior `sanc-1280x800.png` | Deterministic seeded `/anima-arena/sanctuary` reached with explicit marker; startup dialogs resolved via real UI when present. |
| Primary CTA visibility/context | VERIFIED | `final-sanctuary-core.png`, `final-upgrade-state.png`, `sanc-qa-final.json`/`sanc-qa-followup.json` | Contextual CTA observed (e.g. `Nâng cấp Lv.2` in unlocked/waiting/upgradable state; AFK collect when ready). |
| Locked habitat (preview/dialog/Cancel, remains locked) | VERIFIED | `final-locked-preview.png`, `final-unlock-dialog.png`, `final-unlock-cancel.png`, `sanc-qa-final.json` (`locked_habitat`) | Selected locked/preview biome (`Núi lửa`, aria `Xem trước chuồng Núi lửa, chưa mở khóa`) → unlock CTA → existing confirmation dialog → Cancel/Escape; dialogs remaining 0. Safe Confirm not executed (no unnecessary resource mutation); no unlock applied. |
| Upgrade (dialog/Cancel) | VERIFIED | `final-upgrade-state.png`, `final-upgrade-dialog.png`, `final-upgrade-cancel.png`, `sanc-qa-followup.json` (`upgrade_flow`) | `Nâng cấp Lv.2` CTA clicked → existing dialog opened (`Nâng Rừng…`) → Cancel/Escape; dialogs remaining 0. Safe Confirm not executed; level/capacity unchanged by cancel path. |
| AFK waiting/no reward | VERIFIED | `final-sanctuary-core.png`, `sanc-qa-final.json` (`afk_waiting`), prior `sanc-1280x800.png` | `AFK: chưa có thưởng, 0.0/8 giờ` observed in seeded waiting state. |
| AFK collect (deterministic, safe local mutation) | VERIFIED | `final-afk-ready.png`, `final-afk-after-collect.png`, `sanc-qa-followup.json` (`afk_collect`) | Seeded AFK-ready (5h) → clicked primary `Thu hoạch +450 vàng +5 thịt` (existing handler, once) → post-state showed `AFK: chưa có thưởng, 0.0/8 giờ` / collected feedback sample; CTA no longer ready-collect. Mutation executed only in local deterministic state. |
| Creature targeting (roaming/care controls, focus/click inspect) | PARTIALLY VERIFIED | `final-keyboard-targeting.png`, `sanc-qa-followup.json` (`creature_targeting`) | Roaming/care candidate elements detected (biome, roaming beasts with `Lv.`/aria, care target, pet/feed/upgrade controls); safe click/inspect attempted on candidate; selection/focus behavior sampled. Full pet/feed semantic mutation intentionally not forced beyond safe interaction; no semantics changed. |
| Campaign → Sanctuary (real UI click) | VERIFIED | `final-campaign-1280.png`, `final-campaign-to-sanctuary.png`, `sanc-qa-final.json` (`campaign_to_sanctuary`) | Campaign `/anima-arena` → clicked `Chuồng & đội hình` → URL `/anima-arena/sanctuary` with Sanctuary marker detected. |
| `/anima-arena/beasts` regression | VERIFIED | `beasts-1280x800.png`, prior `sanc-qa-results.json` | Direct navigation rendered roster/team/codex UI (prior verified, no regression-inducing changes this pass). |
| Responsive (no horizontal overflow) | VERIFIED | `final-overlap-768x1024.png`, `final-overlap-390x844.png`, `final-overlap-320x700.png`, `final-overlap-390x560.png`, `sanc-qa-followup.json` (`responsive_*`), prior 1280x800 evidence | `scrollW == innerW` / no horizontal overflow at 1280x800, 768x1024, 390x844, 320x700, 390x560. |
| HabitatNextStep overlap (DOM rect measurement) | PARTIALLY VERIFIED | `final-overlap-768x1024.png`, `final-overlap-390x844.png`, `final-overlap-320x700.png`, `final-overlap-390x560.png`, `sanc-qa-followup.json` (`habitat_nextstep_overlap_*`), prior `sanc-qa-targeted.json` (1280x800 `overlap:false`) | 1280x800 previously measured no overlap. For 768x1024/390x844/320x700/390x560, primary CTA rects measured (no visual inference) and no horizontal overflow/layout break observed; `HabitatNextStep` element not detected by bounded selector in those states so overlap area could not be computed against it (`nextStep:null`). No actual overlap evidenced. |
| Keyboard traversal/focus sampling | PARTIALLY VERIFIED | `final-keyboard-targeting.png`, `sanc-qa-followup.json` (`keyboard_access`) | Tab traversal sampled (25 steps): reached biome controls, roaming beast elements (outline/solid focus observed on candidates), and primary CTA reachable; focus samples recorded. Full exhaustive tab order across all contexts and focus return not fully claimed. |
| Dialog accessibility (open, reachable controls, Escape/Cancel) | PARTIALLY VERIFIED | `final-unlock-dialog.png`/`final-unlock-cancel.png`, `final-upgrade-dialog.png`/`final-upgrade-cancel.png`, `sanc-qa-followup.json` (`dialog_accessibility`) | Existing MUI Sanctuary confirmation dialogs opened and dismissed via Cancel/Escape with no remaining dialogs. Full focus-trap/restore behavior not instrumented; not claiming full WCAG compliance. |
| Console/network classification | VERIFIED (classification, local env) | `sanc-qa-final.json`, `sanc-qa-followup.json` (`console_network*`), prior `sanc-qa-results.json` | `401 /api/auth/refresh`: expected local/unauthenticated env, not Sanctuary regression. `static-finch.glb` `ERR_ABORTED`: **not observed** in completed follow-up runs; previously observed during navigations/interrupted runs — classified as likely navigation/cancellation or env interruption, not a proven Sanctuary regression (no broken sanctuary state observed). WebGL/GPU warnings: environment/GPU noise where seen. No sanctuary-specific API errors or runtime exceptions observed. |

## Validation
- **Production code changed this pass:** No (temporary QA scripts + documentation only).
- **Tests:** `npm test -- --run` → **PASS** (56 files, 416 tests) — recorded in prior Phase 6D-2 validation; not rerun this doc-only pass.
- **Typecheck:** `npm run typecheck` → **PASS** — prior recorded run; not rerun this doc-only pass.
- **Build:** `npm run build` → **PASS** — prior recorded run (`vite build`, pre-existing chunk-size/plugin-timing warnings only); not rerun this doc-only pass.
- **Targeted lint (changed sanctuary files):** **PASS** — prior recorded run on `src/features/anima-arena/components/BeastSanctuary.tsx`, `src/pages/AnimaArenaPage.tsx`, `src/features/anima-arena/components/CampaignIslandMap.tsx`.
- **Targeted test:** **PASS** — prior recorded run `npm test -- --run src/features/anima-arena/services/beastEconomy.test.ts` (17/17).

## Changed Files (this evidence-closure pass)
- `docs/phase-6d2-sanctuary-implementation.md` — updated with QA bootstrap diagnosis, runtime evidence, classifications, and final status.
- Temporary QA artifacts only (outside repo): `C:\Users\HiepNC\AppData\Local\Temp\kilo\sanctuary_final_qa.mjs`, `sanctuary_final_followup.mjs`, `qa_diag.mjs`, screenshots, `sanc-qa-final.json`, `sanc-qa-followup.json`, `qa-diag.json`.

## Earlier Phase 6D-2 files (already changed, not reverted)
- Production: `src/features/anima-arena/components/BeastSanctuary.tsx`, `src/pages/AnimaArenaPage.tsx`, `src/features/anima-arena/components/CampaignIslandMap.tsx`.
- Tests: none.
- Unrelated working-tree changes remain untouched.

## Remaining Gaps
- **Safe Confirm mutations (intentionally skipped):** locked-habitat unlock confirm and biome upgrade confirm not executed to avoid unnecessary gameplay/resource/persistence mutations in local QA state; Cancel/no-mutation paths and existing dialogs verified.
- **Creature targeting semantics:** roaming candidates/inspect click/focus sampled; full pet/feed mutation evidence not forced (side-effecting existing handlers) — semantics preserved by source, runtime limited to safe inspection.
- **HabitatNextStep overlap (responsive):** primary CTA rects measured and no horizontal overflow at 768x1024/390x844/320x700/390x560, but `HabitatNextStep` node not detected in those deterministic states so overlap-against-that-element not computable (1280x800 previously measured no overlap).
- **Keyboard/dialog a11y:** sampled tab traversal and dialog open/cancel/escape verified; full focus-trap, focus-restore, and exhaustive tab order not fully instrumented (MUI dialogs).
- **`static-finch.glb` prior aborts:** not reproduced in completed follow-up runs; classified as likely navigation/cancellation or env interruption (not proven Sanctuary regression), not definitively root-caused beyond non-regression observation.

## Gameplay Safety
- **No gameplay, service, backend, persistence, AFK/unlock/upgrade formula, capacity/roaming, feed/pet/cooldown/reward/progression, combat/PvP, or asset semantics changed.** No production code changed in this pass. QA used existing app flows and deterministic local/session storage seeding only; AFK collect mutation executed once via existing handler in local deterministic state to verify runtime behavior (no formula/logic changes).

## Scope
- `Phase 6D-3 NOT STARTED`
